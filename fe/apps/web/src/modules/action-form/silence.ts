import { isVendorId, VENDORS } from "@/modules/config"
import type { SimulationActionBody, SimulationActionOutcome } from "@/modules/types"

type Item = Readonly<Record<string, unknown>>

/** An action that is done and sent no webhook. */
export interface SilentAction {
    readonly vendor: string
    /** The action with its vendor before it, `meta.messages`. */
    readonly actionId: string
    /** The request as it was sent. */
    readonly body: SimulationActionBody
    readonly outcome: SimulationActionOutcome
    /** The vendor's own data as it stood before the action, `state` of its view. */
    readonly state: unknown
    /** The address in the settings, empty while there is none. */
    readonly webhookUrl: string
}

/** Why no webhook went out: a name the words are kept under, and what they name. */
export interface Silence {
    readonly reason: string
    readonly values: Readonly<Record<string, string>>
}

const isItem = (value: unknown): value is Item => typeof value === "object" && value !== null && !Array.isArray(value)

const textIn = (value: unknown, key: string): string => {
    const found = isItem(value) ? value[key] : undefined
    return typeof found === "string" ? found : ""
}

const listIn = (value: unknown, key: string): ReadonlyArray<Item> => {
    const found = isItem(value) ? value[key] : undefined
    return Array.isArray(found) ? found.filter((each) => isItem(each)) : []
}

const plain = (reason: string): Silence => ({ reason, values: {} })

/** The field of a Page an app subscribes to for each action; an action that is not here is never reported. */
const META_FIELDS: ReadonlyMap<string, string> = new Map([
    ["meta.messages", "messages"],
    ["meta.read", "message_reads"],
    ["meta.comments", "feed"],
    ["meta.comments-edit", "feed"],
    ["meta.comments-delete", "feed"],
    ["meta.comments-reply", "feed"],
    ["meta.comments-hide", "feed"],
    ["meta.posts", "feed"],
    ["meta.likes", "feed"],
    ["meta.leads", "leadgen"],
])

/** What the request of a Page action is about: the conversation, the post, the post of a comment, or the lead form. */
const placeOf = ({ body, state }: SilentAction): Item | undefined => {
    const posts = listIn(state, "posts")
    return (
        listIn(state, "conversations").find((each) => each.id === body.conversationId) ??
        posts.find((each) => each.id === body.postId) ??
        posts.find((post) => listIn(post, "comments").some((each) => each.id === body.commentId)) ??
        listIn(state, "leadForms").find((each) => each.id === body.formId)
    )
}

/** Instagram tells an app of a new comment, and of nothing else that happens to a post or a comment. */
const isUnreportedByInstagram = (action: SilentAction, place: Item | undefined): boolean =>
    (textIn(place, "platform") || action.body.platform) === "instagram" &&
    ["meta.posts", "meta.likes", "meta.comments-edit", "meta.comments-delete", "meta.comments-hide"].includes(
        action.actionId,
    )

const metaSilence = (action: SilentAction): Silence => {
    const place = placeOf(action)
    const named = META_FIELDS.get(action.actionId)
    if (named === undefined) return plain("meta.never")
    if (isUnreportedByInstagram(action, place)) return plain("meta.instagram")
    if (action.webhookUrl === "") return plain("noAddress")
    const pages = listIn(action.state, "pages")
    const pageId = textIn(place, "pageId") || action.body.pageId
    const page = pages.find((each) => each.id === pageId) ?? pages[0]
    const subscribed = page?.subscribedFields
    const isInstagramComment = named === "feed" && textIn(place, "platform") === "instagram"
    const field = isInstagramComment ? "comments" : named
    if (Array.isArray(subscribed) && !subscribed.includes(field))
        return { reason: "meta.unsubscribed", values: { page: textIn(page, "id"), field } }
    return plain(action.actionId === "meta.read" ? "meta.read" : "any")
}

/** Google sends to the address of a watch, so the address in the settings says nothing here. */
const googleSilence = ({ actionId, body }: SilentAction): Silence => {
    if (actionId.startsWith("google.reviews")) return plain("google.reviews")
    if (actionId.startsWith("google.events"))
        return { reason: "google.events", values: { calendar: String(body.calendarId) } }
    return plain("google.drive")
}

/** Why an action that is done sent the app no webhook, read from its answer and from the vendor's own data. */
export const silenceOf = (action: SilentAction): Silence => {
    if (action.actionId.includes(".sample-")) return plain("sample")
    const skipped = textIn(action.outcome.result, "skipped")
    if (skipped !== "" && skipped !== "no-address") return plain(`skipped.${skipped}`)
    if (action.vendor === "google") return googleSilence(action)
    // a vendor that is told its addresses by call sends nothing until the app registers one
    if (isVendorId(action.vendor) && VENDORS[action.vendor].registersWebhooksByCall) return plain("unregistered")
    if (action.vendor === "meta") return metaSilence(action)
    if (textIn(action.outcome.result, "status") === "SEND_TO_USER_INBOX") return plain("tiktok.inbox")
    if (action.webhookUrl === "") return plain("noAddress")
    return plain(["zalo.follow", "zalo.read"].includes(action.actionId) ? action.actionId : "any")
}
