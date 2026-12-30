import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { TelegramBot } from "./telegram.contracts"
import type { TelegramOutcome } from "./telegram-answer.policy"
import type { TelegramParams } from "./telegram-params.policy"

/** What a held call does when it goes on, with the data of its bot as it is then. */
export type TelegramResume<Result> = (context: TelegramContext, isOver: boolean) => Result | Promise<Result>

/** What a method or an action works with: the context of the vendor, with one bot as its data. */
export interface TelegramContext extends Omit<SimulationContext<TelegramBot>, "after" | "waitFor"> {
    /** Holds the call open until something happens or the time is up. */
    waitFor<Result>(timeoutMs: number, resume: TelegramResume<Result>): Promise<Result>
}

/** One method of the Bot API; it throws a `TelegramError` when the call is refused. */
export type TelegramMethod = (params: TelegramParams, context: TelegramContext) => TelegramOutcome

/** Some methods by the name the documentation writes. */
export type TelegramMethodTable = Readonly<Record<string, TelegramMethod>>
