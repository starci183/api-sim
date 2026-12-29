import { META_COPY } from "./messages/meta.messages"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import { badParameter, missingObject, graphError } from "./errors.policy"
import { MetaErrorCode } from "./errors/meta.error"
import type { GraphCall, GraphEdge, GraphNode } from "./graph.contracts"
import { graphTime, readEdge } from "./graph.policy"
import { numericId, scopedIdOf } from "./ids.policy"
import type { MetaComment, MetaPage, MetaPost, MetaState } from "./meta.contracts"
import { requiredText, textOf } from "./request.policy"
import { requirePage } from "./tokens.policy"
import { send } from "./webhook.policy"

/** A comment with the post and the Page it stands under. */
export interface CommentPlace {
    /** Page that owns the post. */
    readonly page: MetaPage
    /** Post or Instagram media the comment stands under. */
    readonly post: MetaPost
    /** The comment that was looked up, live in the state. */
    readonly comment: MetaComment
}

/** What happened to a comment, in Meta's words; `edited` and `remove` are a choice (plan section 15). */
export type CommentVerb = "add" | "edited" | "remove" | "hide" | "unhide"

/** The comment of an id with its post and Page, or null. */
export const findComment = (state: MetaState, id: string): CommentPlace | null => {
    for (const post of state.posts) {
        const comment = post.comments.find((one) => one.id === id)
        const page = state.pages.find((one) => one.id === post.pageId)
        if (comment && page) return { page, post, comment }
    }
    return null
}

/** The `from` of a comment. */
export interface CommentAuthor {
    /** Page or Instagram account id for the shop's own comment, else the customer's id for this Page. */
    readonly id: string
    /** Display name shown as the author. */
    readonly name: string
}

/** Who wrote a comment: the Page or its Instagram account, else the customer under the id this Page knows. */
export const authorOf = (
    context: SimulationContext<MetaState>,
    page: MetaPage,
    post: MetaPost,
    one: MetaComment,
): CommentAuthor => {
    const instagram = post.platform === "instagram"
    if (one.profileId === null) {
        const id = instagram ? page.instagramId : page.id
        return { id, name: instagram ? page.instagramUsername : page.name }
    }
    const name = context.profiles.find((profile) => profile.id === one.profileId)?.name ?? META_COPY.someone
    return {
        id: scopedIdOf(post.platform, page.id, one.profileId),
        name: instagram ? name.toLowerCase().replaceAll(" ", ".") : name,
    }
}

/** Queues the webhook of a change of a comment: `comments` for Instagram, `feed` for a Page post. */
export const emitComment = (
    context: SimulationContext<MetaState>,
    place: CommentPlace,
    verb: CommentVerb,
): Array<string> => {
    const { page, post, comment } = place
    const from = authorOf(context, page, post, comment)
    if (post.platform === "instagram") {
        // Instagram sends no webhook for an edit or a removal.
        if (verb !== "add") return []
        const idKey = context.settings.values.instagramCommentId === "comment_id" ? "comment_id" : "id"
        return send(context, page, {
            fields: ["comments", "feed"],
            object: "instagram",
            kind: "changes",
            type: "comments",
            item: {
                field: "comments",
                value: {
                    from: { id: from.id, username: from.name },
                    media: { id: post.id, media_product_type: "FEED" },
                    [idKey]: comment.id,
                    ...(comment.parentId === null ? {} : { parent_id: comment.parentId }),
                    text: comment.message,
                },
            },
        })
    }
    return send(context, page, {
        fields: ["feed"],
        object: "page",
        kind: "changes",
        type: "feed",
        item: {
            field: "feed",
            value: {
                from,
                item: "comment",
                verb,
                comment_id: comment.id,
                post_id: post.id,
                parent_id: comment.parentId ?? post.id,
                created_time: Math.floor(Date.parse(comment.at) / 1000),
                ...(verb === "remove" ? {} : { message: comment.message }),
            },
        },
    })
}

/** Adds a comment; a reply to a reply hangs under the first comment, as Meta nests one level. */
export const addComment = (
    context: SimulationContext<MetaState>,
    post: MetaPost,
    params: Pick<MetaComment, "parentId" | "profileId" | "message">,
): MetaComment => {
    const parent = post.comments.find((one) => one.id === params.parentId)
    const serial = String(context.nextNumber("comment", 1000))
    const comment: MetaComment = {
        ...params,
        parentId: parent ? (parent.parentId ?? parent.id) : null,
        id:
            post.platform === "instagram"
                ? `18${numericId("comment", post.id, serial)}`
                : `${post.id.split("_").at(-1) ?? post.id}_${numericId("comment", post.id, serial)}`,
        hidden: false,
        at: context.now().toISOString(),
        editedAt: null,
    }
    post.comments.push(comment)
    return comment
}

/** Removes a comment with its replies. */
export const removeComment = (post: MetaPost, comment: MetaComment): void => {
    const gone = post.comments.filter((one) => one.id === comment.id || one.parentId === comment.id)
    for (const one of gone) post.comments.splice(post.comments.indexOf(one), 1)
}

/** The comments of a post or the replies of a comment; `filter=stream` gives every depth. */
export const commentEdge = (
    call: GraphCall,
    post: MetaPost,
    parentId: string | null,
    modifiers: Readonly<Record<string, string>>,
): GraphEdge => {
    const page = call.context.state.pages.find((one) => one.id === post.pageId)
    const all = parentId === null && modifiers.filter === "stream"
    const nodes = post.comments
        .filter((one) => all || one.parentId === parentId)
        .map((one) => (page ? commentNode(call, { page, post, comment: one }) : null))
        .filter((node) => node !== null)
    return {
        nodes,
        summary: { order: modifiers.order ?? "chronological", total_count: nodes.length, can_comment: true },
    }
}

/** A comment as a graph object, in the words of its platform. */
export const commentNode = (call: GraphCall, place: CommentPlace): GraphNode => {
    const { page, post, comment } = place
    const from = authorOf(call.context, page, post, comment)
    const replies = (modifiers: Readonly<Record<string, string>>) => commentEdge(call, post, comment.id, modifiers)
    const count = post.comments.filter((one) => one.parentId === comment.id).length
    if (post.platform === "instagram")
        return {
            id: comment.id,
            fields: {
                id: comment.id,
                text: comment.message,
                timestamp: graphTime(comment.at),
                username: from.name,
                from: { id: from.id, username: from.name },
                hidden: comment.hidden,
                like_count: 0,
                parent_id: comment.parentId,
                media: { id: post.id },
            },
            edges: { replies },
            defaults: ["timestamp", "text"],
        }
    return {
        id: comment.id,
        fields: {
            id: comment.id,
            message: comment.message,
            created_time: graphTime(comment.at),
            from,
            parent: comment.parentId === null ? null : { id: comment.parentId },
            is_hidden: comment.hidden,
            can_hide: comment.profileId !== null,
            like_count: 0,
            comment_count: count,
            permalink_url: `${call.context.origin}/${post.id}?comment_id=${comment.id}`,
        },
        edges: { comments: replies },
        defaults: ["created_time", "from", "message"],
    }
}

const manageScope = (post: MetaPost): string =>
    post.platform === "instagram" ? "instagram_manage_comments" : "pages_manage_engagement"

const readScope = (post: MetaPost): string =>
    post.platform === "instagram" ? "instagram_manage_comments" : "pages_read_engagement"

/** `GET` and `POST /{object}/comments` or `/{comment}/replies`, on a post or a comment. */
export const commentsOf = (call: GraphCall, page: MetaPage, post: MetaPost, parent: MetaComment | null): object => {
    if (call.method === "GET") {
        requirePage(call, page, readScope(post))
        const modifiers: Record<string, string> = {}
        for (const name of ["filter", "order"]) {
            const value = textOf(call.params, name)
            if (value !== null) modifiers[name] = value
        }
        return readEdge(call, commentEdge(call, post, parent?.id ?? null, modifiers))
    }
    if (call.method !== "POST") throw badParameter("Unsupported method.")
    requirePage(call, page, manageScope(post))
    const message = requiredText(call.params, "message")
    const comment = addComment(call.context, post, { parentId: parent?.id ?? null, profileId: null, message })
    emitComment(call.context, { page, post, comment }, "add")
    return { id: comment.id }
}

const flagOf = (call: GraphCall, name: string): boolean | null => {
    const value = textOf(call.params, name)
    return value === null ? null : value === "true"
}

/** `POST /{comment}` to hide, show or edit, and `DELETE /{comment}`. */
export const changeComment = (call: GraphCall, place: CommentPlace): object => {
    const { page, post, comment } = place
    requirePage(call, page, manageScope(post))
    if (call.method === "DELETE") {
        removeComment(post, comment)
        emitComment(call.context, place, "remove")
        return { success: true }
    }
    const hidden = flagOf(call, post.platform === "instagram" ? "hide" : "is_hidden")
    const message = textOf(call.params, "message")
    if (hidden === null && !message) throw badParameter("Give is_hidden (hide on Instagram) or message.")
    if (message) {
        if (comment.profileId !== null)
            throw graphError(MetaErrorCode.Permission, "A Page can edit its own comments only.")
        comment.message = message
        comment.editedAt = call.context.now().toISOString()
        emitComment(call.context, place, "edited")
    }
    if (hidden !== null) {
        comment.hidden = hidden
        emitComment(call.context, place, hidden ? "hide" : "unhide")
    }
    return { success: true }
}

/** The comment of an id, or 100/33. */
export const commentById = (state: MetaState, id: string): CommentPlace => {
    const found = findComment(state, id)
    if (!found) throw missingObject(id)
    return found
}
