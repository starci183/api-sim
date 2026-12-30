import { createHash, timingSafeEqual } from "node:crypto"
import type { SimulationContext, SimulationProfile } from "@modules/platform/simulation-vendor"
import { TELEGRAM_BOT_ID } from "./telegram.templates"

/** The digits of a bot id, a colon as it is or URL-encoded, and what only the bot may know. */
const TOKEN = /\d{5,20}(?::|%3a)[\w-]{20,}/gi
const USER_ID_FIRST = 1_100_000_000n
const USER_IDS = 800_000_000n
const USERNAME_MIN = 5

/** A user of the Bot API. */
export interface TelegramUser {
    /** The number Telegram knows the person or bot by. */
    readonly id: number
    /** True for a bot. */
    readonly is_bot: boolean
    /** The name shown. */
    readonly first_name: string
    /** Without the `@`. */
    readonly username: string
    /** The language of the person's app; a bot has none. */
    readonly language_code?: string
}

const digest = (text: string): Buffer => createHash("sha256").update(text).digest()

/** Every bot token written in a text, the generated one or any other: one that was mistyped is a secret as well. */
export const tokensIn = (text: string): ReadonlyArray<string> => text.match(TOKEN) ?? []

/** Equality of a given token and the bot's own, in a time that does not depend on where they differ; an empty one never matches. */
export const matchesToken = (given: string, expected: string): boolean =>
    expected !== "" && timingSafeEqual(digest(given), digest(expected))

/** A stable Telegram id of a profile; it fits in 32 bits and never meets the id of the bot. */
export const telegramUserId = (profileId: string): string => {
    const hex = digest(`telegram:${profileId}`).toString("hex")
    const number = BigInt(`0x${hex.slice(0, 15)}`)
    return (USER_ID_FIRST + (number % USER_IDS)).toString()
}

/** Whose bot it is, with the token. */
export type TelegramOwner = Pick<SimulationContext<unknown>, "shop" | "place" | "settings">

/** The bot as the Bot API describes a user: named as its shop is at Telegram, with the digits before the colon of its token as id. */
export const botUser = ({ shop, place, settings }: TelegramOwner): TelegramUser => ({
    id: Number(/^\d{1,15}(?=:)/.exec(settings.values.botToken ?? "")?.[0] ?? TELEGRAM_BOT_ID),
    is_bot: true,
    first_name: place?.name ?? shop.name,
    username: place?.fields.handle ?? "",
})

/** A person as the Bot API describes a user; the user name is made of the invented address. */
export const personUser = (profileId: string, profiles: ReadonlyArray<SimulationProfile>): TelegramUser => {
    const profile = profiles.find((candidate) => candidate.id === profileId)
    const local = (profile?.email.split("@", 1)[0] ?? "").toLowerCase().replaceAll(/[^a-z0-9_]/g, "_")
    return {
        id: Number(telegramUserId(profileId)),
        is_bot: false,
        first_name: profile?.name ?? "Deleted",
        username: `${local}_sim`.padStart(USERNAME_MIN, "p"),
        language_code: "vi",
    }
}
