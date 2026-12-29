import { META_COPY } from "./messages/meta.messages"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import { badParameter, missingObject, rateRefusal, graphError } from "./errors.policy"
import { MetaErrorCode } from "./errors/meta.error"
import type { GraphCall, GraphNode, GraphParams } from "./graph.contracts"
import { graphTime, readEdge, readNode } from "./graph.policy"
import { scopedIdOf } from "./ids.policy"
import { mediaUrl, newAttachment, publicFiles } from "./media.policy"
import type {
    MetaAttachment,
    MetaConversation,
    MetaMessage,
    MetaPage,
    MetaPlatform,
    MetaQuickReply,
    MetaState,
} from "./meta.contracts"
import { objectOf, structured, textOf } from "./request.policy"
import { requirePage } from "./tokens.policy"
import { send } from "./webhook.policy"

const DAY = 86_400_000

/** The mime type of a kept picture, by its address. */
const pictureType = (url: string): string => (url.endsWith(".jpg") ? "image/jpeg" : "image/png")

const REPLY_DAYS = 7
/** How long `typing_on` lasts by itself. */
const TYPING_MS = 20_000
/** Meta allows thirteen quick replies and shows twenty characters of a title. */
const QUICK_REPLIES = 13
const TITLE_MAX = 20
const PAYLOAD_MAX = 1000
const ATTACHMENT_TYPES: ReadonlySet<string> = new Set(["image", "video", "audio", "file"])

/** The permission of a platform's messages. */
export const messagingScope = (platform: MetaPlatform): string =>
    platform === "instagram" ? "instagram_manage_messages" : "pages_messaging"

/** The id the Page or its Instagram account sends as. */
export const senderId = (page: MetaPage, platform: MetaPlatform): string =>
    platform === "instagram" ? page.instagramId : page.id

/** The conversation of a person with a Page, made when there is none. */
export const conversationOf = (
    context: SimulationContext<MetaState>,
    page: MetaPage,
    platform: MetaPlatform,
    profileId: string,
): MetaConversation => {
    const found = context.state.conversations.find(
        (one) => one.pageId === page.id && one.platform === platform && one.profileId === profileId,
    )
    if (found) return found
    const made: MetaConversation = {
        id: `t_${context.randomHex(16)}`,
        platform,
        pageId: page.id,
        profileId,
        scopedId: scopedIdOf(platform, page.id, profileId),
        lastCustomerAt: null,
        blocked: false,
        messages: [],
    }
    context.state.conversations.push(made)
    return made
}

/** A new message id; Instagram's look different from Messenger's. */
export const messageId = (context: SimulationContext<MetaState>, platform: MetaPlatform): string =>
    `${platform === "instagram" ? "aWdf" : "m_"}${context.randomHex(32)}`

/** The `message` object of a webhook. */
const webhookMessage = (message: MetaMessage): object => ({
    mid: message.id,
    ...(message.text === null ? {} : { text: message.text }),
    ...(message.attachments.length === 0
        ? {}
        : { attachments: message.attachments.map(({ type, url }) => ({ type, payload: { url } })) }),
    ...(message.quickReplyPayload === undefined ? {} : { quick_reply: { payload: message.quickReplyPayload } }),
})

/** Queues the webhook of one message: the customer's, or the echo of the Page's. */
export const emitMessage = (
    context: SimulationContext<MetaState>,
    conversation: MetaConversation,
    message: MetaMessage,
): Array<string> => {
    const page = context.state.pages.find((one) => one.id === conversation.pageId)
    if (!page) return []
    const echo = message.from === "page"
    const customer = { id: conversation.scopedId }
    const business = { id: senderId(page, conversation.platform) }
    const appId = Number(context.settings.values.appId ?? 0)
    return send(context, page, {
        fields: [echo ? "message_echoes" : "messages"],
        object: conversation.platform === "instagram" ? "instagram" : "page",
        kind: "messaging",
        type: echo ? "message_echoes" : "messages",
        item: {
            sender: echo ? business : customer,
            recipient: echo ? customer : business,
            timestamp: Date.parse(message.at),
            message: { ...webhookMessage(message), ...(echo ? { is_echo: true, app_id: appId } : {}) },
        },
    })
}

/** Marks a Page message delivered and queues the receipt; Instagram has no delivery webhook. */
const deliver = (
    context: SimulationContext<MetaState>,
    conversation: MetaConversation,
    message: MetaMessage,
): Array<string> => {
    message.deliveredAt = context.now().toISOString()
    const page = context.state.pages.find((one) => one.id === conversation.pageId)
    if (!page || conversation.platform === "instagram") return []
    return send(context, page, {
        fields: ["message_deliveries"],
        object: "page",
        kind: "messaging",
        type: "message_deliveries",
        item: {
            sender: { id: conversation.scopedId },
            recipient: { id: page.id },
            delivery: { mids: [message.id], watermark: context.now().getTime() },
        },
    })
}

interface Target {
    readonly conversation: MetaConversation
    readonly commentId: string | null
}

/** A private reply: one per comment, within seven days, and no 24-hour window. */
const commentTarget = (call: GraphCall, page: MetaPage, commentId: string): Target => {
    const { context } = call
    for (const post of context.state.posts) {
        const comment = post.comments.find((one) => one.id === commentId)
        if (!comment || post.pageId !== page.id) continue
        if (!comment.profileId) throw badParameter("A Page cannot reply privately to its own comment.")
        requirePage(call, page, messagingScope(post.platform))
        if (context.state.conversations.some((one) => one.messages.some((m) => m.commentId === commentId)))
            throw graphError(MetaErrorCode.AlreadyReplied)
        if (context.now().getTime() - Date.parse(comment.at) > REPLY_DAYS * DAY)
            throw graphError(MetaErrorCode.OutsideWindow, "Private replies are allowed for 7 days.")
        return { conversation: conversationOf(context, page, post.platform, comment.profileId), commentId }
    }
    throw missingObject(commentId)
}

const targetOf = (call: GraphCall, page: MetaPage, recipient: GraphParams): Target => {
    const commentId = textOf(recipient, "comment_id")
    if (commentId) return commentTarget(call, page, commentId)
    const id = textOf(recipient, "id")
    const conversation = call.context.state.conversations.find((one) => one.pageId === page.id && one.scopedId === id)
    if (!conversation) throw badParameter("No matching user found.")
    requirePage(call, page, messagingScope(conversation.platform))
    return { conversation, commentId: null }
}

/** Refuses a send to a blocked customer or outside the window; the `HUMAN_AGENT` tag allows seven days. */
const checkWindow = (call: GraphCall, target: Target): void => {
    const { conversation, commentId } = target
    if (conversation.blocked) throw graphError(MetaErrorCode.Blocked)
    if (commentId) return
    const days = textOf(call.params, "tag") === "HUMAN_AGENT" ? REPLY_DAYS : 1
    const last = conversation.lastCustomerAt
    if (!last || call.context.now().getTime() - Date.parse(last) > days * DAY)
        throw graphError(MetaErrorCode.OutsideWindow)
}

/** The text buttons of a message; other content types of Meta are accepted and not offered. */
const quickRepliesOf = (message: GraphParams): ReadonlyArray<MetaQuickReply> => {
    const listed = structured(message, "quick_replies")
    if (listed === undefined || listed === null) return []
    if (!Array.isArray(listed) || listed.length > QUICK_REPLIES)
        throw badParameter(`quick_replies must be a list of at most ${QUICK_REPLIES}.`)
    return listed.flatMap((entry: unknown) => {
        const one = objectOf({ entry }, "entry")
        if (!one || (textOf(one, "content_type") ?? "text") !== "text") return []
        const title = textOf(one, "title")
        const payload = textOf(one, "payload")
        if (!title || !payload) throw badParameter("A text quick reply needs a title and a payload.")
        if (payload.length > PAYLOAD_MAX) throw badParameter(`A payload has at most ${PAYLOAD_MAX} characters.`)
        return [{ title: title.slice(0, TITLE_MAX), payload }]
    })
}

const contentOf = (call: GraphCall): Pick<MetaMessage, "text" | "attachments" | "quickReplies"> => {
    const message = objectOf(call.params, "message")
    if (!message) throw badParameter("The parameter message is required.")
    const text = textOf(message, "text")
    const attachment = objectOf(message, "attachment")
    const attachments: Array<MetaAttachment> = []
    if (attachment) {
        const type = textOf(attachment, "type") ?? ""
        const kind = ATTACHMENT_TYPES.has(type) ? type : "file"
        attachments.push(
            newAttachment(call.context, kind === "image" || kind === "video" || kind === "audio" ? kind : "file"),
        )
    }
    if (!text && attachments.length === 0) throw badParameter("message needs text or an attachment.")
    if (text && text.length > 2000) throw badParameter("The text must be at most 2000 characters.")
    const quickReplies = quickRepliesOf(message)
    return { text: text === "" ? null : text, attachments, ...(quickReplies.length === 0 ? {} : { quickReplies }) }
}

const countSend = (call: GraphCall, page: MetaPage): void => {
    const hour = Math.floor(call.context.now().getTime() / 3_600_000)
    const pageMessages = call.context.nextNumber(`send:${page.id}:${hour}`, 0)
    const refusal = rateRefusal({ appCalls: 0, pageCalls: 0, pageMessages })
    if (refusal) throw refusal
}

/** `POST /{page}/messages`: a message, a private reply, or a `sender_action`. */
export const sendMessage = (call: GraphCall, page: MetaPage): object => {
    const recipient = objectOf(call.params, "recipient")
    if (!recipient) throw badParameter("The parameter recipient is required.")
    const target = targetOf(call, page, recipient)
    const { conversation } = target
    checkWindow(call, target)
    const action = textOf(call.params, "sender_action")
    if (action !== null) {
        const now = call.context.now()
        if (action === "typing_on") conversation.typingUntil = new Date(now.getTime() + TYPING_MS).toISOString()
        else if (action === "typing_off") conversation.typingUntil = null
        else if (action === "mark_seen") conversation.seenByPageAt = now.toISOString()
        else throw badParameter("sender_action is typing_on, typing_off or mark_seen.")
        return { recipient_id: conversation.scopedId }
    }
    const { context } = call
    const content = contentOf(call)
    countSend(call, page)
    const message: MetaMessage = {
        ...content,
        id: messageId(context, conversation.platform),
        from: "page",
        at: context.now().toISOString(),
        deliveredAt: null,
        readAt: null,
        commentId: target.commentId,
        deliveryId: null,
    }
    conversation.messages.push(message)
    conversation.typingUntil = null
    conversation.seenByPageAt = message.at
    emitMessage(context, conversation, message)
    deliver(context, conversation, message)
    return { recipient_id: conversation.scopedId, message_id: message.id }
}

const nameOf = (context: SimulationContext<MetaState>, profileId: string): string =>
    context.profiles.find((one) => one.id === profileId)?.name ?? META_COPY.someone

const usernameOf = (context: SimulationContext<MetaState>, profileId: string): string =>
    nameOf(context, profileId).toLowerCase().replaceAll(" ", ".")

const messageNode = (call: GraphCall, conversation: MetaConversation, message: MetaMessage): GraphNode => {
    const { context } = call
    const page = context.state.pages.find((one) => one.id === conversation.pageId)
    const business = { id: page ? senderId(page, conversation.platform) : "", name: page?.name }
    const customer = { id: conversation.scopedId, name: nameOf(context, conversation.profileId) }
    const fromPage = message.from === "page"
    return {
        id: message.id,
        fields: {
            id: message.id,
            message: message.text ?? "",
            created_time: graphTime(message.at),
            from: fromPage ? business : customer,
            to: { data: [fromPage ? customer : business] },
            attachments:
                message.attachments.length === 0
                    ? null
                    : {
                          data: publicFiles(context, message.attachments).map(({ type, url }) => ({
                              mime_type: type === "image" ? pictureType(url) : type,
                              ...(type === "image" ? { image_data: { url } } : { file_url: url }),
                          })),
                      },
        },
        defaults: ["created_time"],
    }
}

/** A conversation as a graph object; its messages come newest first. */
export const conversationNode = (call: GraphCall, conversation: MetaConversation): GraphNode => {
    const { context } = call
    const page = context.state.pages.find((one) => one.id === conversation.pageId)
    const last = conversation.messages.at(-1)
    return {
        id: conversation.id,
        fields: {
            id: conversation.id,
            updated_time: last ? graphTime(last.at) : undefined,
            message_count: conversation.messages.length,
            can_reply: !conversation.blocked,
            participants: {
                data: [
                    { id: conversation.scopedId, name: nameOf(context, conversation.profileId) },
                    { id: page ? senderId(page, conversation.platform) : "", name: page?.name },
                ],
            },
        },
        edges: {
            messages: () => ({
                nodes: [...conversation.messages].reverse().map((one) => messageNode(call, conversation, one)),
            }),
        },
        defaults: ["updated_time"],
    }
}

const lastAt = (conversation: MetaConversation): string => conversation.messages.at(-1)?.at ?? ""

/** `GET /{page}/conversations`, newest first, by `platform` and `user_id`. */
export const listConversations = (call: GraphCall, page: MetaPage): object => {
    const platform: MetaPlatform = textOf(call.params, "platform") === "instagram" ? "instagram" : "messenger"
    requirePage(call, page, messagingScope(platform))
    const user = textOf(call.params, "user_id")
    const nodes = call.context.state.conversations
        .filter((one) => one.pageId === page.id && one.platform === platform)
        .filter((one) => user === null || one.scopedId === user)
        .sort((a, b) => lastAt(b).localeCompare(lastAt(a)))
        .map((one) => conversationNode(call, one))
    return readEdge(call, { nodes })
}

/** `GET /{psid}`: what the Page may know of a person who wrote to it. */
export const readPerson = (call: GraphCall, conversation: MetaConversation): object => {
    const page = call.context.state.pages.find((one) => one.id === conversation.pageId)
    if (!page) throw missingObject(conversation.scopedId)
    requirePage(call, page, messagingScope(conversation.platform))
    const { context } = call
    const name = nameOf(context, conversation.profileId)
    const color = context.profiles.find((one) => one.id === conversation.profileId)?.color ?? "teal"
    const [first = name, ...rest] = name.split(" ")
    const instagram = conversation.platform === "instagram"
    return readNode(call, {
        id: conversation.scopedId,
        fields: {
            id: conversation.scopedId,
            name,
            profile_pic: mediaUrl(context, `avatar-${color}`),
            ...(instagram
                ? { username: usernameOf(context, conversation.profileId) }
                : { first_name: rest.at(-1) ?? first, last_name: first }),
        },
        defaults: instagram ? ["name"] : ["first_name", "last_name", "profile_pic"],
    })
}

/** The customer reads what the Page sent: marks it and queues the read receipt. */
export const markRead = (context: SimulationContext<MetaState>, conversation: MetaConversation): Array<string> => {
    const at = context.now().toISOString()
    const unread = conversation.messages.filter((one) => one.from === "page" && one.readAt === null)
    for (const message of unread) message.readAt = at
    const page = context.state.pages.find((one) => one.id === conversation.pageId)
    const last = unread.at(-1)
    if (!page || !last) return []
    const instagram = conversation.platform === "instagram"
    return send(context, page, {
        fields: ["message_reads"],
        object: instagram ? "instagram" : "page",
        kind: "messaging",
        type: "message_reads",
        item: {
            sender: { id: conversation.scopedId },
            recipient: { id: senderId(page, conversation.platform) },
            timestamp: context.now().getTime(),
            // The Instagram field names the message that was read, not a time.
            read: instagram ? { mid: last.id } : { watermark: context.now().getTime() },
        },
    })
}
