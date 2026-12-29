import { createHmac } from "node:crypto"
import { isRecord } from "@modules/platform/primitives"
import type { SimulationWebhookPolicy } from "@modules/platform/simulation-vendor"
import type { SepayAccount, SepayTransaction } from "./sepay.contracts"
import { vietnamTime } from "./sepay-format.policy"

const TIMEOUT_MS = 30_000
const MINUTE_MS = 60_000
const RETRY_MINUTES = [1, 1, 2, 3, 5, 8, 13]

/** The webhook body of one transfer: amounts and the id are numbers, a missing code is null. */
export const webhookPayload = (account: SepayAccount, transaction: SepayTransaction): object => ({
    id: transaction.id,
    gateway: account.bank,
    transactionDate: vietnamTime(transaction.at),
    accountNumber: account.accountNumber,
    subAccount: account.subAccount,
    code: transaction.code,
    content: transaction.content,
    transferType: transaction.amountIn > 0 ? "in" : "out",
    // guess: what the bank puts in `description` differs by bank and is not documented
    description: transaction.content,
    transferAmount: transaction.amountIn > 0 ? transaction.amountIn : transaction.amountOut,
    accumulated: transaction.accumulated,
    referenceCode: transaction.reference,
})

/** An answer body read as JSON, or why it is none. */
interface ReadBody {
    /** The parsed body. */
    readonly value?: unknown
    /** Why it could not be parsed. */
    readonly cause?: unknown
}

/** Reads an answer body. */
const readBody = (body: string): ReadBody => {
    try {
        const value: unknown = JSON.parse(body)
        return { value }
    } catch (cause) {
        return { cause }
    }
}

/** Whether an answer body is a JSON object with `success: true`. */
const saysSuccess = (body: string): boolean => {
    const read = readBody(body)
    return isRecord(read.value) && read.value.success === true
}

/** How SePay sends, signs and judges its webhooks. */
export const SEPAY_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_MINUTES.map((minutes) => minutes * MINUTE_MS),
    scheduleIsPublished: true,
    retriesUnreachable: true,
    serialize: (payload) => Buffer.from(JSON.stringify(payload)),
    sign: ({ body, settings, timestampSeconds }) => {
        const { authMode, webhookApiKey = "", webhookSecret = "" } = settings.values
        if (authMode === "apikey") return { headers: { authorization: `Apikey ${webhookApiKey}` }, signedText: null }
        if (authMode !== "hmac") return { headers: {}, signedText: null }
        const signedText = `${timestampSeconds}.${body.toString("utf8")}`
        const signature = createHmac("sha256", webhookSecret).update(`${timestampSeconds}.`).update(body).digest("hex")
        return {
            headers: {
                "x-sepay-signature": `sha256=${signature}`,
                "x-sepay-timestamp": String(timestampSeconds),
            },
            signedText,
        }
    },
    judge: ({ status, body }, settings) => {
        if (status === 200 || status === 201)
            return saysSuccess(body) ? { ok: true } : { ok: false, failure: "body", retry: false }
        // another 2xx fails for good; outside 2xx it is sent again only when the option is on
        const retry = (status < 200 || status > 299) && settings.values.retryOnServerError === "true"
        return { ok: false, failure: "status", retry }
    },
}
