import { META_COPY } from "./messages/meta.messages"
import { badParameter, missingObject } from "./errors.policy"
import type { GraphCall, GraphNode } from "./graph.contracts"
import { readEdge, readNode } from "./graph.policy"
import { mediaUrl } from "./media.policy"
import type { MetaPage, MetaState } from "./meta.contracts"
import { textOf } from "./request.policy"
import { pageTokenFor, requirePage } from "./tokens.policy"
import { verifyWebhook } from "./webhook.policy"

/** The webhook fields a Page can subscribe to; `comments` stands in for the Instagram field of the app dashboard (guess). */
export const SUBSCRIBABLE: ReadonlyArray<string> = [
    "messages",
    "message_echoes",
    "message_deliveries",
    "message_reads",
    "messaging_postbacks",
    "feed",
    "leadgen",
    "comments",
]

/** The Page of the id, or of the Page token when the id is `me`. */
export const pageById = (state: MetaState, id: string): MetaPage => {
    const page = state.pages.find((candidate) => candidate.id === id)
    if (!page) throw missingObject(id)
    return page
}

/** What the shop wrote about itself on the Page; a field nobody filled in is absent. */
const aboutPage = ({ context }: GraphCall): GraphNode["fields"] => {
    const {
        logo = null,
        cover = null,
        description = "",
        phone = "",
        address = "",
        verified = false,
    } = context.place ?? {}
    const url = logo === null ? mediaUrl(context, "avatar-teal") : context.pictureUrl(logo)
    return {
        picture: { data: { is_silhouette: logo === null, url } },
        cover: cover === null ? undefined : { source: context.pictureUrl(cover) },
        about: description === "" ? undefined : description,
        phone: phone === "" ? undefined : `+${phone}`,
        single_line_address: address === "" ? undefined : address,
        verification_status: verified ? "blue_verified" : "not_verified",
    }
}

/** The Page as a graph object; `access_token` shows for a user token that manages it. */
export const pageNode = (call: GraphCall, page: MetaPage): GraphNode => {
    const manages = call.token.pageIds.includes(page.id)
    const askedToken = (textOf(call.params, "fields") ?? "").includes("access_token")
    let accessToken: string | undefined
    if (manages && askedToken && call.token.kind === "user") accessToken = pageTokenFor(call, page.id)
    const instagram = { id: page.instagramId, username: page.instagramUsername }
    return {
        id: page.id,
        fields: {
            id: page.id,
            name: page.name,
            category: page.category,
            followers_count: page.followers,
            fan_count: page.followers,
            link: `${call.context.origin}/${page.id}`,
            access_token: accessToken,
            instagram_business_account: instagram,
            connected_instagram_account: instagram,
            ...aboutPage(call),
        },
        defaults: ["name"],
    }
}

/** `GET /me`: the Page of a page token, the person of a user token. */
export const readMe = (call: GraphCall): object => {
    const { token, context } = call
    if (token.kind === "page") return readNode(call, pageNode(call, pageById(context.state, token.pageIds[0] ?? "")))
    const profile = context.profiles.find((candidate) => candidate.id === token.profileId)
    const id = token.profileId ?? "me"
    return readNode(call, {
        id,
        fields: { id, name: profile?.name, email: profile?.email },
        defaults: ["name"],
    })
}

/** `GET /me/accounts`: the Pages of a user token with a token each. */
export const listAccounts = (call: GraphCall): object => {
    const { token, context } = call
    if (token.kind !== "user") throw badParameter("me/accounts needs a user access token.")
    const nodes = context.state.pages
        .filter((page) => token.pageIds.includes(page.id) && token.scopes.includes("pages_show_list"))
        .map((page): GraphNode => ({
            id: page.id,
            fields: {
                id: page.id,
                name: page.name,
                category: page.category,
                category_list: [{ id: "1", name: page.category }],
                picture: aboutPage(call).picture,
                access_token: pageTokenFor(call, page.id),
                tasks: ["ADVERTISE", "ANALYZE", "CREATE_CONTENT", "MESSAGING", "MODERATE", "MANAGE"],
            },
            defaults: ["access_token", "category", "category_list", "name", "tasks"],
        }))
    return readEdge(call, { nodes })
}

const fieldsOf = (value: string): Array<string> => {
    const asked = value
        .replaceAll(/[[\]" ]/g, "")
        .split(",")
        .filter((field) => field !== "")
    const unknown = asked.find((field) => !SUBSCRIBABLE.includes(field))
    if (asked.length === 0 || unknown !== undefined)
        throw badParameter(`subscribed_fields must be among: ${SUBSCRIBABLE.join(", ")}.`)
    return asked
}

/** `GET`, `POST` and `DELETE /{page}/subscribed_apps`; subscribing checks the webhook address. */
export const subscribedApps = async (call: GraphCall, page: MetaPage): Promise<object> => {
    requirePage(call, page, "pages_manage_metadata")
    const { context } = call
    if (call.method === "DELETE") {
        page.subscribedFields = []
        return { success: true }
    }
    if (call.method === "POST") {
        const value = textOf(call.params, "subscribed_fields") ?? JSON.stringify(call.params.subscribed_fields ?? [])
        page.subscribedFields = fieldsOf(value)
        if (context.settings.webhookUrl) await verifyWebhook(context)
        return { success: true }
    }
    const id = context.settings.values.appId ?? ""
    const app: GraphNode = {
        id,
        fields: {
            id,
            name: META_COPY.appName,
            category: "Business",
            link: context.origin,
            subscribed_fields: page.subscribedFields,
        },
        defaults: ["category", "link", "name", "subscribed_fields"],
    }
    return readEdge(call, { nodes: page.subscribedFields.length > 0 ? [app] : [] })
}
