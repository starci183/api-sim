import type {
    SimulationContext,
    SimulationResponse,
    SimulationSignInput,
    SimulationSignature,
    SimulationVendor,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import { botContext, parcelOf } from "./telegram-bot.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import { runMethod } from "./telegram-method.policy"
import { paramsOfText, textParam } from "./telegram-params.policy"
import { settleUpdate } from "./telegram-update.policy"
import type { TelegramStore } from "./telegram.contracts"

/** What came of one try, as the simulator tells the vendor. */
type Outcome = Parameters<Required<SimulationVendor<TelegramStore>>["webhookTried"]>[0]

const SECOND_MS = 1000
/** Telegram does not say how long it waits. */
const TIMEOUT_MS = 60_000
/** It does not say when it tries again either. */
const RETRY_SECONDS = [10, 30, 60, 120, 300, 600, 1800, 3600]
const ANSWERED_IN_WEBHOOK = "Carried out from the answer to a webhook; Telegram does not tell the app what came of it."

const sign = ({ settings }: SimulationSignInput): SimulationSignature => {
    const { webhookSecretToken = "" } = settings.values
    const headers: Record<string, string> =
        webhookSecretToken === "" ? {} : { "x-telegram-bot-api-secret-token": webhookSecretToken }
    return { headers, signedText: null }
}

/** How Telegram sends its updates: plain JSON with the secret token in a header, again and again until a 2xx answer. */
export const TELEGRAM_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_SECONDS.map((seconds) => seconds * SECOND_MS),
    scheduleIsPublished: false,
    retriesUnreachable: true,
    serialize: (payload) => Buffer.from(JSON.stringify(parcelOf(payload).update)),
    sign,
    judge: ({ status }) =>
        status >= 200 && status < 300 ? { ok: true } : { ok: false, failure: "status", retry: true },
}

/** What `getWebhookInfo` says about a try that failed. */
const failureWords = ({ verdict, receipt }: Outcome): string => {
    if (receipt !== null) return `The webhook answered ${receipt.status}`
    return !verdict.ok && verdict.failure === "timeout"
        ? "The webhook did not answer in time"
        : "The webhook could not be reached"
}

/** Carries out the method an app names in its answer to a webhook. */
const answeredCall = async (context: TelegramContext, body: string): Promise<void> => {
    const params = paramsOfText(body)
    const method = textParam(params, "method")
    if (method === "") return
    const response: SimulationResponse = await runMethod(method, () => params, context)
    const note = [response.note, ANSWERED_IN_WEBHOOK].filter((sentence) => sentence !== undefined).join(" ")
    context.recordCall({
        target: `/bot${context.settings.values.botToken ?? ""}/${method}`,
        requestBody: body,
        response: { ...response, note },
    })
}

/** What Telegram does after each try: forget the update that arrived, keep the reason of one that did not. */
export const telegramHeard = async (outcome: Outcome, context: SimulationContext<TelegramStore>): Promise<void> => {
    const { botId, update } = parcelOf(outcome.event.payload)
    const bot = context.state.bots.find(({ id }) => id === botId)
    if (!bot) return
    const own = botContext(context, bot)
    if (outcome.verdict.ok) {
        settleUpdate(own, update)
        await answeredCall(own, outcome.receipt?.body ?? "")
        return
    }
    bot.webhook.lastError = { at: context.now().toISOString(), message: failureWords(outcome) }
    if (outcome.isLast) settleUpdate(own, update)
}
