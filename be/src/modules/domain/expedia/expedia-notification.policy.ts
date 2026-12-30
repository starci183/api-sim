import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type {
    ExpediaArgs,
    ExpediaCallbackInput,
    ExpediaCreateCallbackInput,
    ExpediaEventInput,
    ExpediaRoots,
    ExpediaSecretInput,
    ExpediaSubscribeInput,
    ExpediaTestInput,
    ExpediaUndeliveredArgs,
    ExpediaUpdateCallbackInput,
} from "./expedia-api.contracts"
import type { ExpediaCallback, ExpediaState, ExpediaUndelivered } from "./expedia.contracts"
import { ExpediaErrorCode } from "./errors/expedia.error"
import { expediaRefused } from "./expedia-input.policy"
import { pageOf } from "./expedia-inbox.policy"
import { EXPEDIA_EVENTS, noticeOf, sendNotice } from "./expedia-webhook.policy"

type Context = SimulationContext<ExpediaState>

const SECRET_HEX = 40
const DAY_MS = 86_400_000
const YEAR_DAYS = 365
/** How long the former secret keeps signing after a refresh that keeps it. */
const OVERLAP_DAYS = 3
const TIMEOUT_SECONDS = 10
const TEST_WAIT_MS = 15_000

const EVENT_NAMES: ReadonlyArray<string> = Object.values(EXPEDIA_EVENTS)

const localDateTime = (at: number): string => new Date(at).toISOString().slice(0, 19)

const callbackOf = (context: Context, id: string): ExpediaCallback => {
    const found = context.state.callbacks.find((callback) => callback.id === id)
    if (!found) throw expediaRefused(`id: ${id} not found.`, ExpediaErrorCode.Missing)
    return found
}

const checkEvent = (eventType: string): void => {
    if (!EVENT_NAMES.includes(eventType)) throw expediaRefused(`${eventType} is not an event type the simulator sends.`)
}

const checkAddress = async (context: Context, url: string): Promise<void> => {
    const refusal = await context.checkWebhookUrl(url)
    if (refusal !== null) throw expediaRefused(refusal)
}

const checkTimeout = (seconds: number): number => {
    if (seconds < 1 || seconds > TIMEOUT_SECONDS)
        throw expediaRefused(`requestTimeoutSeconds must be 1 to ${TIMEOUT_SECONDS}.`)
    return seconds
}

const newSecret = (context: Context) => ({
    secret: context.randomHex(SECRET_HEX),
    secretExpirationDateTime: localDateTime(context.now().getTime() + YEAR_DAYS * DAY_MS),
})

const create = async (context: Context, input: ExpediaCreateCallbackInput) => {
    await checkAddress(context, input.callbackUrl)
    const { secret, secretExpirationDateTime } = newSecret(context)
    const hex = context.randomHex(32)
    const callbackConfig: ExpediaCallback = {
        id: `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20)}`,
        callbackUrl: input.callbackUrl,
        contactEmail: input.contactEmail,
        requestTimeoutSeconds: checkTimeout(input.requestTimeoutSeconds ?? TIMEOUT_SECONDS),
        apiKey: input.apiKey,
        secret,
        secretExpirationDateTime,
        previousSecret: null,
        previousSecretExpirationDateTime: null,
    }
    context.state.callbacks.push(callbackConfig)
    return { callbackConfig, secret }
}

const update = async (context: Context, input: ExpediaUpdateCallbackInput) => {
    const callback = callbackOf(context, input.callbackConfigId)
    if (input.callbackUrl) await checkAddress(context, input.callbackUrl)
    callback.callbackUrl = input.callbackUrl ?? callback.callbackUrl
    callback.apiKey = input.apiKey ?? callback.apiKey
    callback.contactEmail = input.contactEmail ?? callback.contactEmail
    callback.requestTimeoutSeconds = checkTimeout(input.requestTimeoutSeconds ?? callback.requestTimeoutSeconds)
    return { callbackConfig: callback }
}

const remove = (context: Context, id: string) => {
    callbackOf(context, id)
    context.state.callbacks = context.state.callbacks.filter((callback) => callback.id !== id)
    context.state.subscriptions = context.state.subscriptions.filter((held) => held.callbackConfigId !== id)
    return { callbackConfigId: id }
}

const refresh = (context: Context, id: string, isKept: boolean) => {
    const callback = callbackOf(context, id)
    const until = isKept ? localDateTime(context.now().getTime() + OVERLAP_DAYS * DAY_MS) : null
    const previous = isKept ? callback.secret : null
    Object.assign(callback, newSecret(context), {
        previousSecret: previous,
        previousSecretExpirationDateTime: until,
    })
    return {
        callbackConfigId: id,
        secret: callback.secret,
        secretExpirationDateTime: callback.secretExpirationDateTime,
        previousSecretExpirationDateTime: until,
    }
}

const subscribe = (context: Context, input: ExpediaSubscribeInput) => {
    checkEvent(input.eventType)
    const callbackConfig = callbackOf(context, input.callbackConfigId)
    if (context.state.subscriptions.some((held) => held.eventType === input.eventType))
        throw expediaRefused(`${input.eventType} is already subscribed.`, ExpediaErrorCode.NotAllowed)
    context.state.subscriptions.push({ ...input })
    return { callbackConfig, eventType: input.eventType }
}

const resubscribe = (context: Context, input: ExpediaSubscribeInput) => {
    const callbackConfig = callbackOf(context, input.callbackConfigId)
    const held = context.state.subscriptions.find((candidate) => candidate.eventType === input.eventType)
    if (!held) throw expediaRefused(`${input.eventType} is not subscribed.`, ExpediaErrorCode.Missing)
    held.callbackConfigId = callbackConfig.id
    return { callbackConfig, eventType: input.eventType }
}

const unsubscribe = (context: Context, eventType: string) => {
    if (!context.state.subscriptions.some((held) => held.eventType === eventType))
        throw expediaRefused(`${eventType} is not subscribed.`, ExpediaErrorCode.Missing)
    context.state.subscriptions = context.state.subscriptions.filter((held) => held.eventType !== eventType)
    return { eventType }
}

/** Sends one notification of the given payload and answers with what the app said to it. */
const test = (context: Context, input: ExpediaTestInput) => {
    checkEvent(input.eventType)
    const payload = typeof input.payload === "object" && input.payload !== null ? input.payload : {}
    const notice = noticeOf(context, input.eventType, { ...payload })
    if (sendNotice(context, notice, true) === null)
        throw expediaRefused("No callback takes this event type.", ExpediaErrorCode.NotAllowed)
    return context.waitFor(TEST_WAIT_MS, (later) => {
        const outcome = later.state.tests.find((held) => held.notificationId === notice.notificationId)
        const isDelivered = outcome?.isDelivered === true
        return {
            outcome: isDelivered ? "SUCCESS" : "FAILURE",
            httpStatusCode: outcome?.status ?? null,
            error: isDelivered
                ? null
                : { code: "DELIVERY_FAILED", message: "The callback did not answer with HTTP 200." },
        }
    })
}

const undelivered = (context: Context, args: ExpediaUndeliveredArgs) => {
    const { eventType, creationDateTime: window } = args.filters
    const isAsked = (notice: ExpediaUndelivered): boolean => {
        const at = Date.parse(notice.createdAt)
        if (eventType && notice.eventType !== eventType) return false
        return !window || (at >= Date.parse(window.from) && at <= Date.parse(window.to))
    }
    const page = pageOf(
        context.state.undelivered.filter((notice) => isAsked(notice)),
        args,
    )
    return {
        ...page,
        elements: page.elements.map((notice) => ({
            error: { code: notice.errorCode, message: notice.errorMessage },
            notification: {
                notificationId: notice.notificationId,
                eventType: notice.eventType,
                creationDateTime: notice.createdAt,
                payload: notice.payload,
            },
        })),
    }
}

const profile = (context: Context) => ({
    callbackConfigs: context.state.callbacks,
    subscriptions:
        context.state.subscriptions.length === 0
            ? []
            : [
                  {
                      product: "lodging-supply",
                      eventTypeSubscriptions: context.state.subscriptions.map((held) => ({
                          eventType: held.eventType,
                          callbackConfig: callbackOf(context, held.callbackConfigId),
                      })),
                  },
              ],
})

/** The queries and mutations of the notification service at the root. */
export const notificationRoots = (context: Context): ExpediaRoots => ({
    notificationProfile: () => profile(context),
    notificationEventTypes: () => EVENT_NAMES.map((name) => ({ name, description: name })),
    undeliveredNotifications: (args: ExpediaUndeliveredArgs) => undelivered(context, args),
    createNotificationCallbackConfig: ({ input }: ExpediaArgs<ExpediaCreateCallbackInput>) => create(context, input),
    updateNotificationCallbackConfig: ({ input }: ExpediaArgs<ExpediaUpdateCallbackInput>) => update(context, input),
    deleteNotificationCallbackConfig: ({ input }: ExpediaArgs<ExpediaCallbackInput>) =>
        remove(context, input.callbackConfigId),
    refreshNotificationCallbackConfigSecret: ({ input }: ExpediaArgs<ExpediaSecretInput>) =>
        refresh(context, input.callbackConfigId, input.keepExistingSecretActive),
    subscribeNotificationEventType: ({ input }: ExpediaArgs<ExpediaSubscribeInput>) => subscribe(context, input),
    updateNotificationEventTypeSubscription: ({ input }: ExpediaArgs<ExpediaSubscribeInput>) =>
        resubscribe(context, input),
    unsubscribeNotificationEventType: ({ input }: ExpediaArgs<ExpediaEventInput>) =>
        unsubscribe(context, input.eventType),
    sendTestNotification: ({ input }: ExpediaArgs<ExpediaTestInput>) => test(context, input),
})
