import type { SimulationRoute } from "@modules/platform/simulation-vendor"
import type { SimulationModeSetting } from "./simulation-view.contracts"

/** A vendor that behaves as itself. */
export const NORMAL_MODE: SimulationModeSetting = { mode: "normal", errorKind: "before", remaining: null }

/** What the mode does to one API call. */
export interface ApiEffect {
    /** Wait before answering. */
    readonly delayed: boolean
    /** Answer 500 without running the handler. */
    readonly failBefore: boolean
    /** Run the handler, then answer 500. */
    readonly failAfter: boolean
    /** Answer the expired-token error. */
    readonly expired: boolean
    /** The call spent one use of the mode. */
    readonly used: boolean
}

/** What the mode does to one webhook. */
export interface WebhookEffect {
    /** How many times the same delivery is sent. */
    readonly copies: number
    /** Wait before sending. */
    readonly delayed: boolean
    /** The webhook spent one use of the mode. */
    readonly used: boolean
}

/** The effect on an API call: `duplicate` leaves it alone and `expired` leaves `open` routes alone. */
export const apiEffect = (setting: SimulationModeSetting, access: SimulationRoute<unknown>["access"]): ApiEffect => {
    const failing = setting.mode === "error"
    const delayed = setting.mode === "slow"
    const expired = setting.mode === "expired" && access === "token"
    return {
        delayed,
        failBefore: failing && setting.errorKind === "before",
        failAfter: failing && setting.errorKind === "after",
        expired,
        used: delayed || failing || expired,
    }
}

/** The effect on a webhook: only `duplicate` and `slow` change it. */
export const webhookEffect = (setting: SimulationModeSetting): WebhookEffect => {
    const copies = setting.mode === "duplicate" ? 2 : 1
    const delayed = setting.mode === "slow"
    return { copies, delayed, used: delayed || copies > 1 }
}

/** The setting after one use: a counted mode falls back to normal after its last use. */
export const spendMode = (setting: SimulationModeSetting): SimulationModeSetting => {
    if (setting.remaining === null) return setting
    return setting.remaining <= 1 ? NORMAL_MODE : { ...setting, remaining: setting.remaining - 1 }
}
