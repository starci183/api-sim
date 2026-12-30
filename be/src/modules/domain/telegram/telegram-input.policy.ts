import { TelegramError, TelegramErrorCode } from "./errors/telegram.error"
import type { TelegramReader } from "./telegram.schema"

/** The refusal of an action, with the sentence a person reads. */
export const telegramInvalid = (
    message: string,
    code: TelegramErrorCode = TelegramErrorCode.InputInvalid,
): TelegramError => {
    const params = { message }
    return new TelegramError({ code, params })
}

/** The body of an action as the schema reads it; a wrong one is refused with the shape to send. */
export const telegramInput = <T>(input: unknown, schema: TelegramReader<T>, shape: string): T => {
    const { success, data } = schema.safeParse(input)
    if (!success) throw telegramInvalid(`Send ${shape}.`)
    return data
}
