import type { SimulationContext } from "@modules/platform/simulation-vendor"
import { commentEdge } from "./comments.policy"
import { badParameter } from "./errors.policy"
import type { GraphCall, GraphNode, GraphParams } from "./graph.contracts"
import { graphTime, readEdge } from "./graph.policy"
import { numericId, scopedIdOf } from "./ids.policy"
import { mediaUrl, newAttachment, publicFiles } from "./media.policy"
import type { MetaAttachment, MetaLiker, MetaPage, MetaPost, MetaState } from "./meta.contracts"
import { objectOf, requiredText, structured, textOf } from "./request.policy"
import { requirePage } from "./tokens.policy"
import { send } from "./webhook.policy"

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
/** The window of a scheduled post: 10 minutes to 30 days ahead; newer docs may allow longer. */
const EARLIEST = 10 * MINUTE
const LATEST = 30 * DAY

/** A new id for a post of a Page. */
export const newPostId = (context: SimulationContext<MetaState>, page: MetaPage): string =>
    `${page.id}_${numericId("post", page.id, String(context.nextNumber("post", 1000)))}`

const itemOf = (post: MetaPost): string => {
    const type = post.attachments[0]?.type
    if (type === "video") return "video"
    return type === "image" ? "photo" : "status"
}

/** Queues the `feed` webhook of a published Page post. */
export const emitPost = (context: SimulationContext<MetaState>, page: MetaPage, post: MetaPost): Array<string> => {
    if (post.platform === "instagram" || post.status !== "published") return []
    const link = post.attachments[0]?.url
    return send(context, page, {
        fields: ["feed"],
        object: "page",
        kind: "changes",
        type: "feed",
        item: {
            field: "feed",
            value: {
                from: { id: page.id, name: page.name },
                item: itemOf(post),
                verb: "add",
                post_id: post.id,
                message: post.message,
                ...(link ? { link } : {}),
                published: 1,
                created_time: Math.floor(context.now().getTime() / 1000),
            },
        },
    })
}

/** A person likes a post or takes the like back; a Page post reports it in the `feed` webhook, Instagram does not. */
export const toggleLike = (context: SimulationContext<MetaState>, post: MetaPost, person: MetaLiker): Array<string> => {
    const liked = post.likedBy ?? []
    const taken = liked.includes(person.id)
    post.likedBy = taken ? liked.filter((id) => id !== person.id) : [...liked, person.id]
    post.likes = Math.max(0, post.likes + (taken ? -1 : 1))
    const page = context.state.pages.find((one) => one.id === post.pageId)
    if (!page || post.platform === "instagram") return []
    return send(context, page, {
        fields: ["feed"],
        object: "page",
        kind: "changes",
        type: "feed",
        item: {
            field: "feed",
            value: {
                from: { id: scopedIdOf(post.platform, page.id, person.id), name: person.name },
                item: "reaction",
                reaction_type: "like",
                verb: taken ? "remove" : "add",
                post_id: post.id,
                parent_id: post.id,
                created_time: Math.floor(context.now().getTime() / 1000),
            },
        },
    })
}

/** A post as a graph object; an Instagram media speaks of captions. */
export const postNode = (call: GraphCall, post: MetaPost): GraphNode => {
    const page = call.context.state.pages.find((one) => one.id === post.pageId)
    const files = publicFiles(call.context, post.attachments)
    const picture = files[0]?.url
    const comments = (modifiers: Readonly<Record<string, string>>) => commentEdge(call, post, null, modifiers)
    const likes = () => ({ nodes: [], summary: { total_count: post.likes } })
    const permalink = `${call.context.origin}/${post.id}`
    if (post.platform === "instagram")
        return {
            id: post.id,
            fields: {
                id: post.id,
                caption: post.message,
                media_type: post.attachments[0]?.type === "video" ? "VIDEO" : "IMAGE",
                media_url: picture,
                permalink,
                timestamp: graphTime(post.at),
                username: page?.instagramUsername,
                like_count: post.likes,
                comments_count: post.comments.length,
            },
            edges: { comments },
            defaults: [],
        }
    return {
        id: post.id,
        fields: {
            id: post.id,
            message: post.message,
            created_time: graphTime(post.at),
            updated_time: graphTime(post.at),
            permalink_url: permalink,
            from: { id: post.pageId, name: page?.name },
            is_published: post.status === "published",
            scheduled_publish_time: post.scheduledFor ? Math.floor(Date.parse(post.scheduledFor) / 1000) : undefined,
            full_picture: picture,
            attachments:
                files.length === 0
                    ? null
                    : {
                          data: files.map(({ type, url }) => ({
                              type: type === "video" ? "video_inline" : "photo",
                              media: { image: { src: url } },
                              url,
                          })),
                      },
        },
        edges: { comments, likes, reactions: likes },
        defaults: ["created_time", "message"],
    }
}

/** `GET /{page}/feed`, `/published_posts` and `/scheduled_posts`, newest first. */
export const listPosts = (call: GraphCall, page: MetaPage, status: MetaPost["status"]): object => {
    requirePage(call, page, "pages_read_engagement")
    const nodes = call.context.state.posts
        .filter((post) => post.pageId === page.id && post.platform === "messenger" && post.status === status)
        .map((post) => postNode(call, post))
    return readEdge(call, { nodes })
}

/** When the post goes out: null at once, else the scheduled time, checked. */
const scheduleOf = (call: GraphCall): Pick<MetaPost, "status" | "scheduledFor"> => {
    const published = textOf(call.params, "published") !== "false"
    const at = textOf(call.params, "scheduled_publish_time")
    if (published) {
        if (at !== null) throw badParameter("A scheduled post needs published=false.")
        return { status: "published", scheduledFor: null }
    }
    if (at === null) return { status: "unpublished", scheduledFor: null }
    const time = /^\d+$/.test(at) ? Number(at) * 1000 : Date.parse(at)
    const ahead = time - call.context.now().getTime()
    if (!Number.isFinite(time) || ahead < EARLIEST || ahead > LATEST)
        throw badParameter("scheduled_publish_time must be 10 minutes to 30 days from now.")
    return { status: "scheduled", scheduledFor: new Date(time).toISOString() }
}

const createPost = (call: GraphCall, page: MetaPage, message: string, attachments: Array<MetaAttachment>): MetaPost => {
    const { context } = call
    const post: MetaPost = {
        id: newPostId(context, page),
        platform: "messenger",
        pageId: page.id,
        message,
        attachments,
        ...scheduleOf(call),
        at: context.now().toISOString(),
        madeByApp: true,
        likes: 0,
        comments: [],
    }
    context.state.posts.unshift(post)
    if (post.scheduledFor !== null) {
        const id = post.id
        context.after(Date.parse(post.scheduledFor) - context.now().getTime(), (later) => {
            const found = later.state.posts.find((one) => one.id === id && one.status === "scheduled")
            if (!found) return
            found.status = "published"
            emitPost(later, page, found)
        })
    }
    emitPost(context, page, post)
    return post
}

/** The uploads named by `attached_media`, as a JSON list or as `attached_media[0]` keys of a form. */
const attachedMedia = (call: GraphCall, page: MetaPage): Array<MetaAttachment> => {
    const listed = structured(call.params, "attached_media")
    const indexed = Object.keys(call.params)
        .filter((key) => key.startsWith("attached_media["))
        .map((key) => objectOf(call.params, key))
    const items: Array<unknown> = Array.isArray(listed) ? listed : indexed
    return items.map((item) => {
        const wrapped: GraphParams = { item }
        const id = textOf(objectOf(wrapped, "item") ?? {}, "media_fbid")
        const upload = call.context.state.uploads.find((one) => one.id === id && one.pageId === page.id)
        if (!upload) throw badParameter("attached_media names a photo that does not exist.")
        return upload.attachment
    })
}

/** `POST /{page}/feed`: a text, a link, or a post with several uploaded photos. */
export const publishFeed = (call: GraphCall, page: MetaPage): object => {
    requirePage(call, page, "pages_manage_posts")
    const attachments = attachedMedia(call, page)
    const message = textOf(call.params, "message") ?? ""
    if (message === "" && attachments.length === 0 && !textOf(call.params, "link"))
        throw badParameter("A post needs a message, a link or attached_media.")
    return { id: createPost(call, page, message, attachments).id }
}

/** `POST /{page}/photos`: a photo post, or with `published=false` and no time an upload for `attached_media`. */
export const publishPhoto = (call: GraphCall, page: MetaPage): object => {
    requirePage(call, page, "pages_manage_posts")
    if (!textOf(call.params, "url") && !textOf(call.params, "source"))
        throw badParameter("Give url or the file source.")
    const attachment = newAttachment(call.context, "image")
    const id = numericId("photo", page.id, attachment.url)
    const uploadOnly =
        textOf(call.params, "published") === "false" && textOf(call.params, "scheduled_publish_time") === null
    if (uploadOnly) {
        call.context.state.uploads.push({ id, pageId: page.id, attachment })
        return { id }
    }
    const caption = textOf(call.params, "caption") ?? textOf(call.params, "message") ?? ""
    return { id, post_id: createPost(call, page, caption, [attachment]).id }
}

/** `POST /{page}/videos`. */
export const publishVideo = (call: GraphCall, page: MetaPage): object => {
    requirePage(call, page, "pages_manage_posts")
    if (!textOf(call.params, "file_url") && !textOf(call.params, "source"))
        throw badParameter("Give file_url or the file source.")
    const attachment: MetaAttachment = { type: "video", url: mediaUrl(call.context, call.context.randomHex(16)) }
    const post = createPost(call, page, textOf(call.params, "description") ?? "", [attachment])
    return { id: post.id.split("_").at(-1) }
}

/** `POST /{post}` edits the message and `DELETE /{post}` removes it. */
export const changePost = (call: GraphCall, page: MetaPage, post: MetaPost): object => {
    requirePage(call, page, "pages_manage_posts")
    if (call.method === "DELETE") call.context.state.posts.splice(call.context.state.posts.indexOf(post), 1)
    else post.message = requiredText(call.params, "message")
    return { success: true }
}
