import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { batchOperations } from "./batch.policy"
import type { MetaMessage, MetaPost, MetaState, MetaToken } from "./meta.contracts"
import { paramsOf, presentedToken, segmentsOf, textOf } from "./request.policy"
import { READY_STATE_ENTRY, same } from "./tokens.policy"

type Vendor = Required<SimulationVendor<MetaState>>

type Report = ReturnType<Vendor["tell"]>

type ToldComment = NonNullable<Report["posts"]>[number]["comments"][number]

/** The entry that stands for the ready Page token; its name is no token an app may present. */
const isReady = (entry: MetaToken): boolean => same(entry.token, READY_STATE_ENTRY)

/** Whether a token is one of these: the ready Page token, one that was issued, or the `id|secret` of the app. */
const holds = ({ state, settings }: Parameters<Vendor["owns"]>[1], token: string): boolean => {
    const { appId = "", appSecret = "", pageToken = "" } = settings.values
    if (same(token, pageToken) || same(token, `${appId}|${appSecret}`)) return true
    return state.tokens.some((one) => !isReady(one) && same(token, one.token))
}

/** The token of a batch that has none of its own: the one of its first operation, wherever that carries it. */
const batchToken = (params: Parameters<typeof batchOperations>[0]): string => {
    const [first] = batchOperations(params)
    if (!first) return ""
    const [, query = ""] = first.url.split("?")
    const named = [query, first.body].map((text) => new URLSearchParams(text).get("access_token"))
    return first.token ?? named.find((token) => token !== null) ?? ""
}

/**
 * Whose call it is: the app id opens the sign-in page and buys the tokens, the token carries every other call (a batch
 * without one goes by its first operation), and a picture belongs to the shop it was sent at.
 */
export const metaOwns: Vendor["owns"] = (request, own) => {
    const [first, ...rest] = segmentsOf(request.path)
    if (first === "_media") return own.state.media.some(({ name }) => name === rest[0])
    const { appId = "" } = own.settings.values
    if (first === "dialog") return same(request.query.get("client_id") ?? "", appId)
    const params = paramsOf(request)
    if (first === "oauth") return same(textOf(params, "client_id") ?? "", appId)
    const isBatch = first === undefined && params.batch !== undefined
    return holds(own, presentedToken(request, params) ?? (isBatch ? batchToken(params) : ""))
}

/** The connected app keeps its tokens, the fields it subscribed to and its proven webhook address. */
export const metaKeep: Vendor["keep"] = (old, fresh) => {
    fresh.tokens = [...fresh.tokens, ...old.tokens.filter((token) => !isReady(token))]
    fresh.webhookVerified = old.webhookVerified
    for (const page of fresh.pages)
        page.subscribedFields = old.pages.find(({ id }) => id === page.id)?.subscribedFields ?? []
}

/** The first picture as a file can hold it: a picture somebody sent by its bytes, any other by its address. */
const pictureOf = (state: MetaState, { attachments }: MetaPost | MetaMessage): string | null => {
    const url = attachments.find(({ type }) => type === "image")?.url
    if (url === undefined) return null
    const sent = state.media.find(({ name }) => url.endsWith(`/_media/${name}`))
    return sent ? `data:${sent.type};base64,${sent.content}` : url
}

/** The comments below one comment, or below the post for null. */
const commentsUnder = (post: MetaPost, parentId: string | null): Array<ToldComment> =>
    post.comments
        .filter((comment) => comment.parentId === parentId)
        .map((comment) => ({
            personId: comment.profileId,
            text: comment.message,
            at: comment.at,
            replies: parentId === null ? commentsUnder(post, comment.id) : [],
        }))

/** The published posts and the conversations, for a download. */
export const metaTell: Vendor["tell"] = (state) => ({
    posts: state.posts
        .filter(({ status }) => status === "published")
        .map((post) => ({
            on: post.platform === "instagram" ? "instagram" : "facebook",
            text: post.message,
            picture: pictureOf(state, post),
            likes: post.likes,
            at: post.at,
            comments: commentsUnder(post, null),
        })),
    conversations: state.conversations.map((chat) => ({
        on: chat.platform === "instagram" ? "instagram" : "facebook",
        personId: chat.profileId,
        messages: chat.messages.map((message) => ({
            from: message.from === "customer" ? "customer" : "shop",
            text: message.text ?? "",
            picture: pictureOf(state, message),
            at: message.at,
        })),
    })),
})
