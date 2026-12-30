import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { SapoStore, SapoWebhook } from "./sapo.contracts"
import { sapoError, sapoInvalid, sapoNotFound } from "./sapo-answer.policy"
import { sapoBody } from "./sapo-body.policy"
import { sapoWebhookSchema, type SapoWebhookFields } from "./sapo.schema"
import { instantOf } from "./sapo-format.policy"
import { listed, picked } from "./sapo-list.policy"
import { offsetOf } from "./sapo-record.policy"
import { idIn, sapoRoute, type SapoCaller } from "./sapo-route.policy"
import { SAPO_IDS, SAPO_TOPICS } from "./sapo.templates"

const BAD_REQUEST = 400
const CREATED = 201
const HOOKS_MAX = 100

/** A webhook as the API shows it: without what only the simulator keeps. */
const shownHook = ({ id, topic, address, format, created_on, modified_on }: SapoWebhook) => ({
    id,
    topic,
    address,
    format,
    created_on,
    modified_on,
})

const isWeb = (text: string): boolean => /^https?:\/\//i.test(text) && URL.canParse(text)

/** What is wrong with the members of a webhook, as the 422 of their field, or null. */
const refusalOf = ({ topic, address, format }: SapoWebhookFields): SimulationResponse | null => {
    if (topic !== undefined && !SAPO_TOPICS.includes(topic)) return sapoInvalid("topic", "is not a topic")
    if (address !== undefined && !isWeb(address)) return sapoInvalid("address", "must be an http or https address")
    if (format !== undefined && format !== "json") return sapoInvalid("format", "only json is simulated")
    return null
}

const bodyOf = (request: SimulationRequest): SapoWebhookFields | null =>
    sapoBody(request, sapoWebhookSchema)?.webhook ?? null

const unreadable = (): SimulationResponse => sapoError(BAD_REQUEST, "The body is not the JSON this call takes")

const create = async (
    request: SimulationRequest,
    context: SimulationContext<SapoStore>,
    { owner }: SapoCaller,
): Promise<SimulationResponse> => {
    const body = bodyOf(request)
    if (!body) return unreadable()
    const { topic, address } = body
    if (!topic) return sapoInvalid("topic", "can't be blank")
    if (!address) return sapoInvalid("address", "can't be blank")
    const refusal = refusalOf(body)
    if (refusal) return refusal
    const barred = await context.checkWebhookUrl(address)
    if (barred) return sapoInvalid("address", barred)
    if (context.state.webhooks.length >= HOOKS_MAX) return sapoInvalid("base", "Too many webhooks in the simulator")
    const at = instantOf(context.now())
    const webhook: SapoWebhook = {
        id: context.nextNumber("webhook", offsetOf(context.shop.id) + SAPO_IDS.webhook),
        topic,
        address,
        format: "json",
        created_on: at,
        modified_on: at,
        owner,
    }
    context.state.webhooks.push(webhook)
    return { status: CREATED, json: { webhook: shownHook(webhook) } }
}

const hookAt = (state: SapoStore, text: string | undefined): SapoWebhook | null =>
    state.webhooks.find((candidate) => candidate.id === idIn(text)) ?? null

const update = async (
    request: SimulationRequest,
    context: SimulationContext<SapoStore>,
): Promise<SimulationResponse> => {
    const webhook = hookAt(context.state, request.params.id)
    if (!webhook) return sapoNotFound()
    const body = bodyOf(request)
    if (!body) return unreadable()
    const refusal = refusalOf(body)
    if (refusal) return refusal
    const barred = body.address === undefined ? null : await context.checkWebhookUrl(body.address)
    if (barred) return sapoInvalid("address", barred)
    webhook.topic = body.topic ?? webhook.topic
    webhook.address = body.address ?? webhook.address
    webhook.modified_on = instantOf(context.now())
    return { status: 200, json: { webhook: shownHook(webhook) } }
}

const filtered = (state: SapoStore, query: URLSearchParams) => {
    const is = (name: string, value: string): boolean => (query.get(name) ?? value) === value
    return state.webhooks
        .filter((hook) => is("topic", hook.topic) && is("address", hook.address))
        .map((hook) => shownHook(hook))
}

/** The webhook calls; `count.json` stands before the path of one webhook. */
export const SAPO_HOOK_ROUTES: ReadonlyArray<SimulationRoute<SapoStore>> = [
    ...sapoRoute("GET", "/webhooks.json", "", ({ query }, { state }) => ({
        status: 200,
        json: { webhooks: listed(filtered(state, query), query) },
    })),
    ...sapoRoute("GET", "/webhooks/count.json", "", ({ query }, { state }) => ({
        status: 200,
        json: { count: filtered(state, query).length },
    })),
    ...sapoRoute("GET", "/webhooks/:id", "", ({ params, query }, { state }) => {
        const webhook = hookAt(state, params.id)
        return webhook ? { status: 200, json: { webhook: picked(shownHook(webhook), query) } } : sapoNotFound()
    }),
    ...sapoRoute("POST", "/webhooks.json", "", create),
    ...sapoRoute("PUT", "/webhooks/:id", "", update),
    ...sapoRoute("DELETE", "/webhooks/:id", "", ({ params }, { state }) => {
        const webhook = hookAt(state, params.id)
        if (!webhook) return sapoNotFound()
        state.webhooks = state.webhooks.filter((candidate) => candidate !== webhook)
        return { status: 200, json: {} }
    }),
]
