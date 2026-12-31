import { META_COPY } from "./messages/meta.messages"
import { badParameter, missingObject } from "./errors.policy"
import type { GraphCall, GraphNode } from "./graph.contracts"
import { readEdge, readNode } from "./graph.policy"
import { mediaUrl } from "./media.policy"
import type { MetaPage, MetaState } from "./meta.contracts"
import { textOf } from "./request.policy"
import { pageTokenFor, requirePage } from "./tokens.policy"
import { verifyWebhook } from "./webhook.policy"

/**
 * Every `subscribed_fields` value of Meta's reference for `POST /{page-id}/subscribed_apps`, read on 2026-12-31 at
 * developers.facebook.com/docs/graph-api/reference/page/subscribed_apps; `comments` stands in for the Instagram field
 * of the app dashboard (guess).
 */
export const SUBSCRIBABLE: ReadonlyArray<string> = (
    "feed mention name picture category description conversations feature_access_list inbox_labels standby " +
    "message_mention messages message_reactions messaging_account_linking messaging_checkout_updates " +
    "messaging_customer_information message_echoes message_edits message_deliveries message_context " +
    "messaging_game_plays messaging_optins messaging_optouts messaging_payments messaging_postbacks " +
    "messaging_pre_checkouts message_reads messaging_referrals messaging_handovers messaging_policy_enforcement " +
    "marketing_message_delivery_failed marketing_message_echoes marketing_message_deliveries " +
    "marketing_message_clicks marketing_message_reads messaging_appointments messaging_direct_sends " +
    "messaging_fblogin_account_linking user_action messaging_feedback send_cart group_feed calls " +
    "call_permission_reply call_settings_update response_feedback messaging_integrity business_integrity " +
    "messaging_in_thread_lead_form_submit message_template_status_update founded company_overview mission " +
    "products general_info leadgen leadgen_fat leadgen_update location hours parking public_transit " +
    "page_about_story mcom_invoice_change invoice_access_invoice_change invoice_access_invoice_draft_change " +
    "invoice_access_onboarding_status_active invoice_access_bank_slip_events local_delivery phone email website " +
    "ratings attire payment_options culinary_team general_manager price_range awards hometown current_location " +
    "bio affiliation birthday personal_info personal_interests members checkins page_upcoming_change " +
    "page_change_proposal merchant_review product_review videos live_videos video_text_question_responses " +
    "registration payment_request_update publisher_subscriptions invalid_topic_placeholder " +
    "marketing_messages_subscriber_upload_status follow story_share comment_poll_response story_poll_response " +
    "comments"
).split(" ")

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
