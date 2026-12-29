import { isRecord } from "@modules/platform/primitives"
import type { SimulationContext } from "@modules/platform/simulation"
import { matchesToken } from "./telegram-identity.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import type { TelegramBot, TelegramStore } from "./telegram.contracts"

/** One update on its way, with the bot it is for; only the update leaves the simulator. */
export interface TelegramParcel {
    /** The `id` of the bot. */
    readonly botId: string
    /** The body of the webhook. */
    readonly update: unknown
}

/** A bot, or undefined when there is none. */
export type TelegramBotFound = TelegramBot | undefined

/**
 * The context of one bot: its own chats, updates and files as `state`. The settings are those of the vendor, which has one
 * bot; a second bot gets its own token, name and webhook address here.
 */
export const botContext = (context: SimulationContext<TelegramStore>, bot: TelegramBot): TelegramContext => {
    const { after: _after, ...shared } = context
    return {
        ...shared,
        state: bot,
        get settings() {
            return context.settings
        },
        get profiles() {
            return context.profiles
        },
        emit: (event) => context.emit({ ...event, payload: { botId: bot.id, update: event.payload } }),
        waitFor: (timeoutMs, resume) =>
            context.waitFor(timeoutMs, (next, isOver) => {
                // after a reset the bot is a new one with the same id
                const same = next.state.bots.find(({ id }) => id === bot.id) ?? bot
                return resume(botContext(next, same), isOver)
            }),
    }
}

/** The bot whose token this is. */
export const botOfToken = (context: SimulationContext<TelegramStore>, token: string): TelegramBotFound =>
    context.state.bots.find((bot) => matchesToken(token, botContext(context, bot).settings.values.botToken ?? ""))

/** The bot an action of a person is about: the first, since the sample has one. */
export const actingBot = (context: SimulationContext<TelegramStore>): TelegramBotFound => context.state.bots[0]

/** The event data of a webhook, read back. */
export const parcelOf = (payload: unknown): TelegramParcel =>
    isRecord(payload) && typeof payload.botId === "string"
        ? { botId: payload.botId, update: payload.update }
        : { botId: "", update: payload }
