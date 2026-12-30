import type { SimulationResponse } from "@modules/platform/simulation-vendor"
import { TelegramError, TelegramErrorCode } from "./errors/telegram.error"

/** What a method of the Bot API made. */
export interface TelegramResult {
    /** The `result` of the answer. */
    readonly result: unknown
}

/** What a method answers, at once or later. */
export type TelegramOutcome = TelegramResult | Promise<TelegramResult>

/** A refusal of a Bot API method. The documentation lists neither codes nor words, so both are the simulator's choice. */
export const refusal = (status: number, message: string, retryAfter = 0): TelegramError =>
    new TelegramError({ code: TelegramErrorCode.CallRefused, params: { status, message, retryAfter } })

/** A refusal with status 400, the usual one. */
export const badRequest = (message: string): TelegramError => refusal(400, `Bad Request: ${message}`)

/** The answer of a method that did its work. */
export const telegramOk = ({ result }: TelegramResult): SimulationResponse => ({
    status: 200,
    json: { ok: true, result },
})

/** The answer of a method that did not: the status stands in the body too. */
export const telegramFailed = (status: number, description: string, retryAfter = 0): SimulationResponse => ({
    status,
    json: {
        ok: false,
        error_code: status,
        description,
        ...(retryAfter > 0 ? { parameters: { retry_after: retryAfter } } : {}),
    },
})

/** The answer to a refused call. */
export const telegramRefused = ({ params }: TelegramError): SimulationResponse =>
    telegramFailed(Number(params.status), String(params.message), Number(params.retryAfter))

/** Telegram's shape of a 500. */
export const telegramServerError = (): SimulationResponse => telegramFailed(500, "Internal Server Error")

/** The answer to a token that is not the bot's. */
export const telegramUnauthorized = (): SimulationResponse => telegramFailed(401, "Unauthorized")

/** The answer to an address that is no method. */
export const telegramNotFound = (): SimulationResponse => telegramFailed(404, "Not Found")
