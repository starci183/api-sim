import { refusal, type TelegramOutcome, type TelegramResult } from "./telegram-answer.policy"
import type { TelegramContext, TelegramMethodTable } from "./telegram-method.contracts"
import { jsonParam, numberParam, type TelegramParams } from "./telegram-params.policy"
import { dropOldUpdates, recallUpdates } from "./telegram-update.policy"
import { telegramKindsSchema } from "./telegram.schema"

const SECOND_MS = 1000
const POLL_ID_HEX = 16
const OFFSET_MOST = 10 ** 14
/** The server ends a long poll itself after this long. */
const TIMEOUT_MOST = 50
const LIMIT_MOST = 100

/** One `getUpdates` that is being answered. */
interface Poll {
    /** Tells it from a later one. */
    readonly id: string
    /** The most updates it takes. */
    readonly limit: number
    /** The real time it ends at, in milliseconds. */
    readonly until: number
}

/** Forgets what the offset confirms: everything before it, or, when it is negative, all but the last ones. */
const confirm = (context: TelegramContext, offset: number): void => {
    const { state } = context
    dropOldUpdates(context)
    state.updates = offset < 0 ? state.updates.slice(offset) : state.updates.filter(({ id }) => id >= offset)
}

const checkNoWebhook = ({ settings }: TelegramContext): void => {
    if (settings.webhookUrl !== "")
        throw refusal(
            409,
            "Conflict: getUpdates does not work while a webhook is set; delete it with deleteWebhook first",
        )
}

/** Answers at once when there is something, otherwise waits for it as long as the app asked. */
const answered = (context: TelegramContext, poll: Poll, isOver: boolean): TelegramOutcome => {
    const { state } = context
    const taken = state.updates.slice(0, poll.limit)
    const left = poll.until - context.realNow().getTime()
    if (taken.length > 0 || isOver || left <= 0) {
        if (state.pollId === poll.id) state.pollId = null
        return { result: taken.map(({ payload }) => payload) }
    }
    state.pollId = poll.id
    return context.waitFor<TelegramResult>(left, (next, isTimeUp) => {
        checkNoWebhook(next)
        return answered(next, poll, isTimeUp)
    })
}

const getUpdates = (params: TelegramParams, context: TelegramContext): TelegramOutcome => {
    const { state } = context
    checkNoWebhook(context)
    const wanted = jsonParam(params, "allowed_updates", telegramKindsSchema)
    if (wanted !== null) state.webhook.allowedUpdates = wanted
    if (state.updates.some(({ deliveryId }) => deliveryId !== null)) {
        // the address was cleared by hand: nothing goes there any more
        context.dropRetries()
        recallUpdates(context)
    }
    confirm(context, numberParam(params, "offset", { least: -OFFSET_MOST, most: OFFSET_MOST, fallback: 0 }))
    const seconds = numberParam(params, "timeout", { least: 0, most: TIMEOUT_MOST, fallback: 0 })
    const poll: Poll = {
        id: context.randomHex(POLL_ID_HEX),
        limit: numberParam(params, "limit", { least: 1, most: LIMIT_MOST, fallback: LIMIT_MOST }),
        until: context.realNow().getTime() + seconds * SECOND_MS,
    }
    return answered(context, poll, false)
}

/** How an app fetches its updates itself. */
export const TELEGRAM_POLL_METHODS: TelegramMethodTable = { getUpdates }
