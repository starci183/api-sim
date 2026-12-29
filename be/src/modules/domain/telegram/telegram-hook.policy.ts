import { badRequest, type TelegramResult } from "./telegram-answer.policy"
import { unixSeconds } from "./telegram-message.policy"
import type { TelegramContext, TelegramMethodTable } from "./telegram-method.contracts"
import { flagParam, jsonParam, numberParam, textParam, type TelegramParams } from "./telegram-params.policy"
import { dropOldUpdates, recallUpdates, sendWaiting } from "./telegram-update.policy"
import { telegramKindsSchema } from "./telegram.schema"

const SECRET = /^[\w-]{1,256}$/
const CONNECTIONS = { least: 1, most: 100, fallback: 40 }

/** Points the webhooks elsewhere and hands over what waits; an empty address leaves it to `getUpdates`. */
const point = async (context: TelegramContext, params: TelegramParams, url: string, secret: string): Promise<void> => {
    const { state } = context
    const refused = await context.pointWebhook({ webhookUrl: url, values: { webhookSecretToken: secret } })
    if (refused !== null) throw badRequest(`bad webhook: ${refused}`)
    if (flagParam(params, "drop_pending_updates")) state.updates = []
    dropOldUpdates(context)
    recallUpdates(context)
    state.webhook.lastError = null
}

const deleteWebhook = async (params: TelegramParams, context: TelegramContext): Promise<TelegramResult> => {
    await point(context, params, "", "")
    context.state.webhook.hasCertificate = false
    return { result: true }
}

const setWebhook = async (params: TelegramParams, context: TelegramContext): Promise<TelegramResult> => {
    const url = textParam(params, "url").trim()
    if (url === "") return deleteWebhook(params, context)
    const secret = textParam(params, "secret_token")
    if (secret !== "" && !SECRET.test(secret))
        throw badRequest("secret_token takes 1 to 256 characters of A-Z, a-z, 0-9, _ and -")
    const { state } = context
    const wanted = jsonParam(params, "allowed_updates", telegramKindsSchema)
    await point(context, params, url, secret)
    state.webhook.allowedUpdates = wanted ?? state.webhook.allowedUpdates
    state.webhook.maxConnections = numberParam(params, "max_connections", CONNECTIONS)
    state.webhook.hasCertificate = params.files.has("certificate")
    // a long poll that is open ends now and is refused
    state.pollId = null
    context.wake()
    sendWaiting(context)
    return { result: true }
}

const getWebhookInfo = (_params: TelegramParams, context: TelegramContext): TelegramResult => {
    dropOldUpdates(context)
    const { webhook, updates } = context.state
    const { webhookUrl: url } = context.settings
    const { lastError } = webhook
    return {
        result: {
            url,
            has_custom_certificate: webhook.hasCertificate,
            pending_update_count: updates.length,
            ...(lastError === null
                ? {}
                : { last_error_date: unixSeconds(lastError.at), last_error_message: lastError.message }),
            ...(url === "" ? {} : { max_connections: webhook.maxConnections }),
            ...(webhook.allowedUpdates === null || webhook.allowedUpdates.length === 0
                ? {}
                : { allowed_updates: webhook.allowedUpdates }),
        },
    }
}

/** How an app has its updates sent to it. */
export const TELEGRAM_HOOK_METHODS: TelegramMethodTable = { setWebhook, deleteWebhook, getWebhookInfo }
