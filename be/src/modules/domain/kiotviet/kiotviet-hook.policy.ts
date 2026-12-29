/** `/webhooks`: the app registers its addresses by call, one for each type. */
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
    SimulationVendor,
} from "@modules/platform/simulation-vendor"
import type { KiotVietRegistration, KiotVietStore } from "./kiotviet.contracts"
import { kiotvietDeleted, kiotvietError, kiotvietMissing, kiotvietOk } from "./kiotviet-answer.policy"
import { kiotvietBody } from "./kiotviet-input.policy"
import { pageOf, type KiotVietRow } from "./kiotviet-page.policy"
import { kiotvietRoute } from "./kiotviet-route.policy"
import { webhookSchema } from "./kiotviet.schema"
import { registrationView } from "./kiotviet-view.mapper"
import { STOPPING_STATUSES } from "./kiotviet-webhook.policy"
import { kiotvietTime } from "./kiotviet-words.policy"

type Context = SimulationContext<KiotVietStore>

/** The event types the page lists. */
export const WEBHOOK_TYPES: ReadonlyArray<string> = [
    "customer.update",
    "customer.delete",
    "product.update",
    "product.delete",
    "stock.update",
    "order.update",
    "invoice.update",
    "pricebook.update",
    "pricebook.delete",
    "pricebookdetail.update",
    "pricebookdetail.delete",
    "category.update",
    "category.delete",
    "branch.update",
    "branch.delete",
    "payment.qr.update",
]

const FIRST_ID = 1_500_000
const SECRET_MIN = 8

/** What the subscriber must send: 8 characters or more, Base64-encoded. */
const isSecret = (secret: string): boolean =>
    /^[A-Za-z0-9+/]+={0,2}$/.test(secret) && Buffer.from(secret, "base64").length >= SECRET_MIN

const register = async (request: SimulationRequest, context: Context): Promise<SimulationResponse> => {
    const read = kiotvietBody(request, webhookSchema)
    if ("refusal" in read) return read.refusal
    const { Type, Url, IsActive, Description, Secret } = read.body.Webhook
    if (!WEBHOOK_TYPES.includes(Type)) return kiotvietError(400, "Unknown webhook type")
    // assumed: what a second registration of a type gets is not documented
    if (context.state.webhooks.some((hook) => hook.type === Type))
        return kiotvietError(400, "This type has a webhook already")
    if (Secret && !isSecret(Secret)) return kiotvietError(400, "Secret is 8 characters or more, Base64-encoded")
    const refused = await context.checkWebhookUrl(Url)
    if (refused !== null) return kiotvietError(400, refused)
    const hook: KiotVietRegistration = {
        id: String(context.nextNumber("webhook", FIRST_ID)),
        type: Type,
        url: Url,
        secret: Secret?.length ? Secret : null,
        isActive: IsActive ?? true,
        description: Description ?? "",
        modifiedDate: context.now().toISOString(),
    }
    context.state.webhooks.push(hook)
    return kiotvietOk(registrationView(context.state, hook))
}

const rows = (context: Context): Array<KiotVietRow> =>
    context.state.webhooks.map((hook) => ({
        ...registrationView(context.state, hook),
        modifiedDate: kiotvietTime(hook.modifiedDate),
    }))

const one = (request: SimulationRequest, context: Context): SimulationResponse => {
    const found = rows(context).find((hook) => String(hook.id) === request.params.id)
    return found ? kiotvietOk(found) : kiotvietMissing("The webhook")
}

const remove = (request: SimulationRequest, context: Context): SimulationResponse => {
    const kept = context.state.webhooks.filter((hook) => hook.id !== request.params.id)
    if (kept.length === context.state.webhooks.length) return kiotvietMissing("The webhook")
    context.state.webhooks = kept
    return kiotvietDeleted("message.hookDeleted")
}

/** The routes of the registrations. */
export const KIOTVIET_HOOK_ROUTES: ReadonlyArray<SimulationRoute<KiotVietStore>> = [
    kiotvietRoute("POST", "/webhooks", register),
    kiotvietRoute("GET", "/webhooks", (request, context) => kiotvietOk(pageOf(rows(context), request.query))),
    kiotvietRoute("GET", "/webhooks/:id", one),
    kiotvietRoute("DELETE", "/webhooks/:id", remove),
]

type Tried = Required<SimulationVendor<KiotVietStore>>["webhookTried"]

/** After an answer of 400, 401, 403, 404 or 405 the endpoint gets nothing more: its registration turns inactive. */
export const kiotvietTried: Tried = ({ event, receipt }, context) => {
    if (!receipt || !STOPPING_STATUSES.has(receipt.status)) return
    for (const hook of context.state.webhooks)
        if (hook.type === event.type && hook.url === event.url) hook.isActive = false
}
