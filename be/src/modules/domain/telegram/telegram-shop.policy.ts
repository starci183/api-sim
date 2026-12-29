import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { matchesToken } from "./telegram-identity.policy"
import type { TelegramBot, TelegramMessage, TelegramStore } from "./telegram.contracts"

type Vendor = Required<SimulationVendor<TelegramStore>>

/** The token in the path of a method or of a file, its colon as it is or URL-encoded. */
const TOKEN_IN_PATH = /^\/(?:file\/)?bot([^/]+)\//
const FILE = /^\/files\/([^/]+)$/

/** Whose call it is: the token in the path names the bot, and a file for the screens belongs to the bot that has it. */
export const telegramOwns: Vendor["owns"] = ({ path }, { state, settings }) => {
    const fileId = FILE.exec(path)?.[1]
    if (fileId !== undefined) return state.bots.some(({ files }) => files.some(({ id }) => id === fileId))
    const token = (TOKEN_IN_PATH.exec(path)?.[1] ?? "").replace(/%3a/i, ":")
    return matchesToken(token, settings.values.botToken ?? "")
}

/** What `setWebhook` asked for lasts as long as the address, which a reset leaves in place. */
export const telegramKeep: Vendor["keep"] = (old, fresh) => {
    for (const bot of fresh.bots) {
        const before = old.bots.find(({ id }) => id === bot.id)
        if (before) bot.webhook = { ...before.webhook, lastError: null }
    }
}

/** The picture of a message as a file can hold it: one the bot has by its bytes, any other by its address. */
const pictureOf = ({ files }: TelegramBot, { photo }: TelegramMessage): string | null => {
    if (photo === null) return null
    const kept = files.find(({ id }) => id === photo.fileId)
    return kept && kept.content !== "" ? `data:${kept.type};base64,${kept.content}` : photo.url
}

/** The private chats, for a download. A file of shops has no form for groups, buttons and documents. */
export const telegramTell: Vendor["tell"] = ({ bots }) => ({
    conversations: bots.flatMap((bot) =>
        bot.chats.flatMap(({ profileId, messages }) =>
            profileId === null
                ? []
                : [
                      {
                          on: "telegram" as const,
                          personId: profileId,
                          messages: messages.map((message) => ({
                              from: message.profileId === null ? ("shop" as const) : ("customer" as const),
                              text: message.text === "" ? (message.document?.name ?? "") : message.text,
                              picture: pictureOf(bot, message),
                              at: message.at,
                          })),
                      },
                  ],
        ),
    ),
})
