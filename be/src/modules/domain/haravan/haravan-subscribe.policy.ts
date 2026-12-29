import { isRecord } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
    SimulationVendor,
} from "@modules/platform/simulation-vendor"
import type { HaravanStore } from "./haravan.contracts"
import { haravanUnprocessable } from "./haravan-answer.policy"
import { HARAVAN_TOPICS } from "./haravan-event.policy"
import { haravanRoute } from "./haravan-route.policy"

const PATH = "/api/subscribe"
const SCOPE = "wh_api"
const ID_HEX = 24

const done = (): SimulationResponse => ({ status: 200, json: { error: false } })

/** The check Haravan makes of an app's callback: it must answer the challenge when the verify token is its own. */
const subscribe = async (
    _: SimulationRequest,
    context: SimulationContext<HaravanStore>,
): Promise<SimulationResponse> => {
    if (context.settings.webhookUrl === "") return haravanUnprocessable("No callback URL is set")
    const challenge = context.randomHex(ID_HEX)
    const receipt = await context.probe({
        "hub.mode": "subscribe",
        "hub.verify_token": context.settings.values.verifyToken ?? "",
        "hub.challenge": challenge,
    })
    if (receipt?.status !== 200 || receipt.body.trim() !== challenge)
        return haravanUnprocessable("The callback URL did not answer the challenge")
    context.state.subscription ??= context.randomHex(ID_HEX)
    return done()
}

const list = (_: SimulationRequest, context: SimulationContext<HaravanStore>): SimulationResponse => {
    const { subscription } = context.state
    const url = context.settings.webhookUrl
    const data =
        subscription === null
            ? []
            : HARAVAN_TOPICS.map((topic, index) => ({ id: `${subscription}-${index + 1}`, event: topic, url }))
    return { status: 200, json: { data } }
}

/** A webhook of the app that failed its last try ends the subscription, as after 19 failures at the vendor. */
export const haravanHeard: Required<SimulationVendor<HaravanStore>>["webhookTried"] = (
    { event, verdict, isLast },
    context,
) => {
    const isApp = isRecord(event.payload) && event.payload.signer === "app"
    if (isApp && isLast && !verdict.ok) context.state.subscription = null
}

/** Subscribes, lists and removes the app's webhooks, as `webhook.haravan.com` does. */
export const HARAVAN_SUBSCRIBE_ROUTES: ReadonlyArray<SimulationRoute<HaravanStore>> = [
    haravanRoute("POST", PATH, SCOPE, subscribe),
    haravanRoute("GET", PATH, SCOPE, list),
    haravanRoute("DELETE", PATH, SCOPE, (_, context) => {
        context.state.subscription = null
        return done()
    }),
]
