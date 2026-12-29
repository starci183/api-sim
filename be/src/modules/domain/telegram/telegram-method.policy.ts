import type { SimulationResponse } from "@modules/platform/simulation-vendor"
import { TelegramError } from "./errors/telegram.error"
import { telegramFailed, telegramOk, telegramRefused } from "./telegram-answer.policy"
import { TELEGRAM_COMMAND_METHODS } from "./telegram-command.policy"
import { TELEGRAM_EDIT_METHODS } from "./telegram-edit.policy"
import { TELEGRAM_HOOK_METHODS } from "./telegram-hook.policy"
import { TELEGRAM_LOOKUP_METHODS } from "./telegram-lookup.policy"
import type { TelegramContext, TelegramMethod } from "./telegram-method.contracts"
import type { TelegramParams } from "./telegram-params.policy"
import { TELEGRAM_POLL_METHODS } from "./telegram-poll.policy"
import { TELEGRAM_SEND_METHODS } from "./telegram-send.policy"
import { TELEGRAM_UNKNOWN_METHOD } from "./telegram.templates"

const TABLE = {
    ...TELEGRAM_LOOKUP_METHODS,
    ...TELEGRAM_POLL_METHODS,
    ...TELEGRAM_HOOK_METHODS,
    ...TELEGRAM_SEND_METHODS,
    ...TELEGRAM_EDIT_METHODS,
    ...TELEGRAM_COMMAND_METHODS,
}
/** The Bot API does not mind how a name is cased. */
const METHODS: ReadonlyMap<string, TelegramMethod> = new Map(
    Object.entries(TABLE).map(([name, method]) => [name.toLowerCase(), method]),
)

const unknownMethod = (name: string): SimulationResponse => ({
    ...telegramFailed(404, TELEGRAM_UNKNOWN_METHOD),
    note: `api-sim does not simulate the method "${name}". The real Bot API may have it. Simulated: ${Object.keys(TABLE).join(", ")}.`,
})

/** Runs one method of the Bot API; `read` gives its parameters, and a refusal while reading is an answer too. */
export const runMethod = async (
    name: string,
    read: () => TelegramParams,
    context: TelegramContext,
): Promise<SimulationResponse> => {
    const method = METHODS.get(name.toLowerCase())
    if (!method) return unknownMethod(name)
    try {
        return telegramOk(await method(read(), context))
    } catch (error) {
        if (error instanceof TelegramError) return telegramRefused(error)
        throw error
    }
}
