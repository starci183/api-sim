import { createHmac } from "node:crypto"
import { isRecord } from "@modules/platform/primitives"
import type { SimulationContext, SimulationVendor, SimulationWebhookPolicy } from "@modules/platform/simulation-vendor"
import type { MisaStore } from "./misa.contracts"
import { misaTime } from "./misa-format.policy"

/** What each processed request answers with, `data_type` of the callback: saved, deleted, or a catalogue entry made. */
export const MISA_CALLBACK_TYPES = { save: 1, delete: 2, dictionary: 7 } as const

/** How long MISA takes to process a request. Guess: no time is documented. */
export const MISA_PROCESSING_MS = 2000

const TIMEOUT_MS = 10_000
const KEPT = 100

/** One processed record in the `data` of a callback. */
export interface MisaResult {
    /** The id the app gave the record. */
    readonly org_refid: string
    /** Whether it was processed. */
    readonly success: boolean
    /** MISA's code of the failure, or null. */
    readonly error_code: string | null
    /** The failure in words, or empty. */
    readonly error_message: string
    /** The id of this processing. */
    readonly session_id: string
    /** Why the callback before this one failed, or null. */
    readonly error_call_back_message: string | null
    /** The type of the voucher, for a voucher. */
    readonly voucher_type?: number
}

/** `signature`: HMAC-SHA256 of the `data` string with the ClientID as the key, in lower-case hex. */
export const misaSignature = (data: string, clientId: string): string =>
    createHmac("sha256", clientId).update(data, "utf8").digest("hex")

/** Sends what the processing came to: one callback, unless it is to be lost. */
export const sendCallback = (
    context: SimulationContext<MisaStore>,
    dataType: number,
    orgCompanyCode: string,
    results: ReadonlyArray<MisaResult>,
    lost: boolean,
): void => {
    const data = JSON.stringify(results)
    const clientId = context.settings.values.clientId ?? ""
    const failed = results.find((result) => !result.success)
    const payload = {
        success: failed === undefined,
        app_id: clientId,
        error_code: failed?.error_code ?? "",
        error_message: failed?.error_message ?? "",
        signature: misaSignature(data, clientId),
        data_type: dataType,
        org_company_code: orgCompanyCode,
        data,
    }
    const delivery = lost ? null : context.emit({ type: `callback.${dataType}`, payload })
    context.state.callbacks = [
        ...context.state.callbacks,
        { at: context.now().toISOString(), dataType, orgCompanyCode, data, lost: delivery === null },
    ].slice(-KEPT)
}

/** The stored callbacks that never left, between two dates, newest last. */
export const lostCallbacks = (state: MisaStore, from: string, to: string): ReadonlyArray<object> =>
    state.callbacks
        .filter((callback) => {
            const at = misaTime(callback.at)
            return callback.lost && at >= from && at.slice(0, to.length) <= to
        })
        .map((callback) => ({
            data_type: callback.dataType,
            org_company_code: callback.orgCompanyCode,
            data: callback.data,
            created_date: misaTime(callback.at),
        }))

/** One try of a webhook, as the engine tells it. */
type WebhookOutcome = Parameters<NonNullable<SimulationVendor["webhookTried"]>>[0]

/** An answer body read as JSON, or why it is none. */
interface ReadBody {
    /** The parsed body. */
    readonly value?: unknown
    /** Why it could not be parsed. */
    readonly cause?: unknown
}

const readBody = (body: string): ReadBody => {
    try {
        const value: unknown = JSON.parse(body)
        return { value }
    } catch (cause) {
        return { cause }
    }
}

const answered = (body: string): boolean => {
    const { value } = readBody(body)
    return isRecord(value) && value.Success === true
}

/** Notes what became of a callback: the history call lists the ones that did not arrive, and the next one says why. */
export const misaHeard = ({ event, verdict }: WebhookOutcome, context: SimulationContext<MisaStore>): void => {
    if (!isRecord(event.payload)) return
    const { data } = event.payload
    const sent = context.state.callbacks.find((callback) => callback.data === data)
    if (sent) sent.lost = !verdict.ok
    context.state.lastCallbackError = verdict.ok ? null : `The last callback failed: ${verdict.failure}.`
}

/** How MISA calls the app back: the signature stands in the body, and no retry is documented. */
export const MISA_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: [],
    scheduleIsPublished: false,
    retriesUnreachable: false,
    serialize: (payload) => Buffer.from(JSON.stringify(payload)),
    sign: ({ event }) => ({
        headers: {},
        signedText: isRecord(event.payload) ? String(event.payload.data) : null,
    }),
    judge: ({ status, body }) => {
        if (status !== 200) return { ok: false, failure: "status", retry: false }
        return answered(body) ? { ok: true } : { ok: false, failure: "body", retry: false }
    },
}
