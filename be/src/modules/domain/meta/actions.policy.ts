import { MetaErrorCode } from "./errors/meta.error"
import { actionInput } from "./errors.policy"
import {
    readPicture,
    type SimulationAction,
    type SimulationActionResult,
    type SimulationContext,
} from "@modules/platform/simulation-vendor"
import { isRecord } from "@modules/platform/primitives"
import { addComment, emitComment, findComment, removeComment, type CommentPlace } from "./comments.policy"
import { META_COPY } from "./messages/meta.messages"
import { addLead } from "./leads.policy"
import { keepPicture, newAttachment } from "./media.policy"
import {
    metaBlockSchema,
    metaCommentDeleteSchema,
    metaCommentEditSchema,
    metaCommentHideSchema,
    metaCommentReplySchema,
    metaCommentSchema,
    metaLeadSchema,
    metaLikeSchema,
    metaMessageSchema,
    metaPostSchema,
    metaReadSchema,
    metaSampleSchema,
    metaSignInSchema,
    metaVerifySchema,
} from "./meta.schema"
import { metaSampleAnswer } from "./meta-sample.policy"
import { conversationOf, emitMessage, markRead, messageId } from "./messages.policy"
import type {
    MetaAttachment,
    MetaConversation,
    MetaMessage,
    MetaPage,
    MetaPlatform,
    MetaPost,
    MetaState,
} from "./meta.contracts"
import { emitPost, newPostId, toggleLike } from "./posts.policy"
import { numericId } from "./ids.policy"
import { answerSignIn } from "./signin.policy"
import { verifyWebhook } from "./webhook.policy"

type Input = Readonly<Record<string, unknown>>

const inputOf = (value: unknown): Input => {
    if (!isRecord(value)) throw actionInput("Send a JSON object.")
    return value
}

const optionalText = (input: Input, name: string): string | null => {
    const value = input[name]
    if (value === undefined || value === null) return null
    if (typeof value !== "string" || value.length > 2000)
        throw actionInput(`${name} must be a text of at most 2000 characters.`)
    return value
}

const text = (input: Input, name: string): string => {
    const value = optionalText(input, name)?.trim()
    if (!value) throw actionInput(`${name} is required.`)
    return value
}

const texts = (input: Input, name: string): Array<string> | null => {
    const value = input[name]
    if (value === undefined) return null
    if (!Array.isArray(value)) throw actionInput(`${name} must be a list of texts.`)
    return value.filter((item: unknown) => typeof item === "string")
}

const platformOf = (input: Input): MetaPlatform => (input.platform === "instagram" ? "instagram" : "messenger")

const pageOf = (context: SimulationContext<MetaState>, input: Input): MetaPage => {
    const id = optionalText(input, "pageId")
    const page = context.state.pages.find((one) => id === null || one.id === id)
    if (!page) throw actionInput("There is no such Page.", MetaErrorCode.PageMissing)
    return page
}

const profileOf = (context: SimulationContext<MetaState>, input: Input): string => {
    const id = text(input, "profileId")
    if (!context.profiles.some((one) => one.id === id))
        throw actionInput(`There is no profile "${id}".`, MetaErrorCode.ProfileMissing)
    return id
}

const conversationBy = (context: SimulationContext<MetaState>, input: Input): MetaConversation => {
    const id = text(input, "conversationId")
    const found = context.state.conversations.find((one) => one.id === id)
    if (!found) throw actionInput(`There is no conversation "${id}".`, MetaErrorCode.ConversationMissing)
    return found
}

const postBy = (context: SimulationContext<MetaState>, id: string): MetaPost => {
    const found = context.state.posts.find((one) => one.id === id && one.status === "published")
    if (!found) throw actionInput(`There is no published post "${id}".`, MetaErrorCode.PostMissing)
    return found
}

const commentBy = (context: SimulationContext<MetaState>, input: Input): CommentPlace => {
    const id = text(input, "commentId")
    const found = findComment(context.state, id)
    if (!found) throw actionInput(`There is no comment "${id}".`, MetaErrorCode.CommentMissing)
    return found
}

/** The picture the person chose, or an invented one. */
const chosenPicture = (context: SimulationContext<MetaState>, input: Input): MetaAttachment => {
    const { picture: chosen } = input
    if (chosen === undefined) return newAttachment(context, "image")
    const picture = typeof chosen === "string" ? readPicture(chosen) : null
    if (picture === null)
        throw actionInput("A picture is a JPEG or PNG of at most 1 MB, as a data URL.", MetaErrorCode.PictureRefused)
    return keepPicture(context, picture)
}

const customerMessage = (context: SimulationContext<MetaState>, input: Input): SimulationActionResult => {
    const platform = platformOf(input)
    const image = input.image === true
    const body = image ? optionalText(input, "text") : text(input, "text")
    const conversation = conversationOf(context, pageOf(context, input), platform, profileOf(context, input))
    if (conversation.blocked)
        throw actionInput("This customer blocked the Page; unblock first.", MetaErrorCode.CustomerBlockedPage)
    const payload = optionalText(input, "quickReply")
    const message: MetaMessage = {
        ...(payload === null ? {} : { quickReplyPayload: payload }),
        id: messageId(context, platform),
        from: "customer",
        text: body,
        attachments: image ? [chosenPicture(context, input)] : [],
        at: context.now().toISOString(),
        deliveredAt: null,
        readAt: null,
        commentId: null,
        deliveryId: null,
    }
    conversation.lastCustomerAt = message.at
    const deliveryIds = emitMessage(context, conversation, message)
    const kept = { ...message, deliveryId: deliveryIds[0] ?? null }
    conversation.messages.push(kept)
    return { deliveryIds, result: kept }
}

const customerComment = (context: SimulationContext<MetaState>, input: Input): SimulationActionResult => {
    const post = postBy(context, text(input, "postId"))
    const page = pageOf(context, { pageId: post.pageId })
    const parentId = optionalText(input, "parentId")
    if (parentId !== null && !post.comments.some((one) => one.id === parentId))
        throw actionInput("The parent comment is not on this post.", MetaErrorCode.ParentElsewhere)
    const comment = addComment(context, post, {
        parentId,
        profileId: profileOf(context, input),
        message: text(input, "message"),
    })
    return { deliveryIds: emitComment(context, { page, post, comment }, "add"), result: comment }
}

const pagePost = (context: SimulationContext<MetaState>, input: Input): SimulationActionResult => {
    const page = pageOf(context, input)
    const platform = platformOf(input)
    const message = text(input, "message")
    const post: MetaPost = {
        id:
            platform === "instagram"
                ? `17${numericId("media", page.id, String(context.nextNumber("post", 1000)))}`
                : newPostId(context, page),
        platform,
        pageId: page.id,
        message,
        attachments: input.image === true || platform === "instagram" ? [chosenPicture(context, input)] : [],
        status: "published",
        scheduledFor: null,
        at: context.now().toISOString(),
        madeByApp: false,
        likes: 0,
        comments: [],
    }
    context.state.posts.unshift(post)
    return { deliveryIds: emitPost(context, page, post), result: post }
}

const like = (context: SimulationContext<MetaState>, input: Input): SimulationActionResult => {
    const post = postBy(context, text(input, "postId"))
    const id = profileOf(context, input)
    const name = context.profiles.find((one) => one.id === id)?.name ?? META_COPY.someone
    return { deliveryIds: toggleLike(context, post, { id, name }), result: { id: post.id, likes: post.likes } }
}

const editComment = (context: SimulationContext<MetaState>, input: Input): SimulationActionResult => {
    const place = commentBy(context, input)
    place.comment.message = text(input, "message")
    place.comment.editedAt = context.now().toISOString()
    return { deliveryIds: emitComment(context, place, "edited"), result: place.comment }
}

const deleteComment = (context: SimulationContext<MetaState>, input: Input): SimulationActionResult => {
    const place = commentBy(context, input)
    removeComment(place.post, place.comment)
    return { deliveryIds: emitComment(context, place, "remove"), result: { id: place.comment.id } }
}

/** The owner of the Page answers by hand; the app hears of it as it does of its own reply. */
const replyAsPage = (context: SimulationContext<MetaState>, input: Input): SimulationActionResult => {
    const { page, post, comment: parent } = commentBy(context, input)
    const comment = addComment(context, post, {
        parentId: parent.id,
        profileId: null,
        message: text(input, "message"),
    })
    return { deliveryIds: emitComment(context, { page, post, comment }, "add"), result: comment }
}

const hideComment = (context: SimulationContext<MetaState>, input: Input): SimulationActionResult => {
    const place = commentBy(context, input)
    const { comment } = place
    if (comment.profileId === null)
        throw actionInput("A Page cannot hide its own comment.", MetaErrorCode.OwnCommentHidden)
    const hidden = input.hidden !== false
    if (comment.hidden === hidden) return { deliveryIds: [], result: comment }
    comment.hidden = hidden
    return { deliveryIds: emitComment(context, place, hidden ? "hide" : "unhide"), result: comment }
}

const lead = (context: SimulationContext<MetaState>, input: Input): SimulationActionResult => {
    const id = optionalText(input, "formId")
    const form = context.state.leadForms.find((one) => id === null || one.id === id)
    if (!form) throw actionInput("There is no such lead form.", MetaErrorCode.LeadFormMissing)
    const made = addLead(context, form, profileOf(context, input))
    return { deliveryIds: made.deliveryIds, result: made.lead }
}

const signIn = (context: SimulationContext<MetaState>, input: Input): SimulationActionResult => {
    if (typeof input.allow !== "boolean") throw actionInput("allow must be true or false.")
    const redirectTo = answerSignIn(context, {
        requestId: text(input, "requestId"),
        allow: input.allow,
        profileId: optionalText(input, "profileId"),
        pageIds: texts(input, "pageIds"),
        scopes: texts(input, "scopes"),
    })
    return { deliveryIds: [], result: { redirectTo } }
}

type Run = (context: SimulationContext<MetaState>, input: Input) => SimulationActionResult

type ActionText = Pick<SimulationAction<MetaState>, "summary" | "input" | "example">

const action = (name: string, text: ActionText, run: Run): SimulationAction<MetaState> => ({
    name,
    ...text,
    run: (input, context) => run(context, inputOf(input)),
})

const PAGE_POST = "100900000000001_8549465465094605"
const FIRST_CHAT = "t_7095136552148006"
const FIRST_COMMENT = "8549465465094605_1"

/** Everything a person at the screen does; `verify` takes no input. */
export const META_ACTIONS: ReadonlyArray<SimulationAction<MetaState>> = [
    action(
        "messages",
        {
            summary: "A customer sends a message to the Page or its Instagram account.",
            input: metaMessageSchema,
            example: { profileId: "p-an", platform: "messenger", text: META_COPY.exampleMessage },
        },
        customerMessage,
    ),
    action(
        "read",
        {
            summary: "A customer reads what the Page sent in a conversation.",
            input: metaReadSchema,
            example: { conversationId: FIRST_CHAT },
        },
        (context, input) => {
            const conversation = conversationBy(context, input)
            return { deliveryIds: markRead(context, conversation), result: conversation }
        },
    ),
    action(
        "block",
        {
            summary: "A customer blocks the Page, or unblocks it.",
            input: metaBlockSchema,
            example: { conversationId: FIRST_CHAT, blocked: true },
        },
        (context, input) => {
            const conversation = conversationBy(context, input)
            conversation.blocked = input.blocked !== false
            return { deliveryIds: [], result: conversation }
        },
    ),
    action(
        "comments",
        {
            summary: "A person comments on a post of the Page.",
            input: metaCommentSchema,
            example: { profileId: "p-an", postId: PAGE_POST, message: META_COPY.exampleComment },
        },
        customerComment,
    ),
    action(
        "likes",
        {
            summary: "A person likes a post of the Page, or takes the like back.",
            input: metaLikeSchema,
            example: { profileId: "p-an", postId: PAGE_POST },
        },
        like,
    ),
    action(
        "comments-edit",
        {
            summary: "The author of a comment changes its words.",
            input: metaCommentEditSchema,
            example: { commentId: FIRST_COMMENT, message: META_COPY.exampleCommentEdit },
        },
        editComment,
    ),
    action(
        "comments-delete",
        {
            summary: "The author of a comment deletes it.",
            input: metaCommentDeleteSchema,
            example: { commentId: FIRST_COMMENT },
        },
        deleteComment,
    ),
    action(
        "comments-reply",
        {
            summary: "The owner of the Page answers a comment outside the app.",
            input: metaCommentReplySchema,
            example: { commentId: FIRST_COMMENT, message: META_COPY.exampleReply },
        },
        replyAsPage,
    ),
    action(
        "comments-hide",
        {
            summary: "The owner of the Page hides a comment, or shows it again.",
            input: metaCommentHideSchema,
            example: { commentId: FIRST_COMMENT, hidden: true },
        },
        hideComment,
    ),
    action(
        "posts",
        {
            summary: "The Page publishes a post outside the app.",
            input: metaPostSchema,
            example: { message: META_COPY.examplePost, platform: "messenger" },
        },
        pagePost,
    ),
    action(
        "leads",
        {
            summary: "A person sends a lead form of a Page ad.",
            input: metaLeadSchema,
            example: { profileId: "p-an" },
        },
        lead,
    ),
    action(
        "sign-in",
        {
            summary: "A person answers the Facebook Login page the app opened.",
            input: metaSignInSchema,
            example: { requestId: "the id of a pending sign-in page", allow: true, profileId: "p-an" },
        },
        signIn,
    ),
    {
        name: "sample-answer",
        summary: "The simulator writes a sample answer in the place of an app; only while no app is connected.",
        input: metaSampleSchema,
        example: { profileId: "p-an", platform: "messenger", text: META_COPY.exampleSample },
        run: metaSampleAnswer,
    },
    {
        name: "verify",
        summary: "Meta calls the app's webhook address with the verification challenge.",
        input: metaVerifySchema,
        example: {},
        run: async (_input, context) => ({
            deliveryIds: [],
            result: { verified: await verifyWebhook(context) },
        }),
    },
]
