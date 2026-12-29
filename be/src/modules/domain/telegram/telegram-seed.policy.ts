import type { SimulationVendor } from "@modules/platform/simulation"
import { TELEGRAM_MESSAGES } from "./messages/telegram.messages"
import { newChat } from "./telegram-chat.policy"
import { telegramUserId } from "./telegram-identity.policy"
import type { TelegramBot, TelegramChat, TelegramMessage, TelegramStore } from "./telegram.contracts"
import { TELEGRAM_GROUP_ID } from "./telegram.templates"

type OldConversation = Exclude<Parameters<SimulationVendor["seed"]>[1]["content"], "sample">["conversations"][number]

const HOUR_MS = 3_600_000
const SECOND_MS = 1000

const words = (key: string): string => TELEGRAM_MESSAGES.vi[key] ?? ""

const message = (
    id: string,
    at: string,
    given: Pick<TelegramMessage, "profileId" | "text"> & Partial<TelegramMessage>,
): TelegramMessage => ({
    entities: [],
    photo: null,
    document: null,
    replyToId: null,
    buttons: [],
    service: null,
    isSeen: true,
    editedAt: null,
    ...given,
    id,
    at,
})

const button = (column: number, key: string, value: string): TelegramMessage["buttons"][number] => ({
    id: `2.0.${column}`,
    row: 0,
    column,
    text: words(key),
    kind: "callback",
    value,
    style: null,
})

/** The chats of the sample: a person who started the bot an hour ago, and a group it is in. */
const sampleChats = (now: Date): Array<TelegramChat> => {
    const at = new Date(now.getTime() - HOUR_MS).toISOString()
    return [
        newChat(
            {
                id: telegramUserId("p-an"),
                type: "private",
                name: "",
                profileId: "p-an",
                memberIds: ["p-an"],
            },
            [
                message("1", at, {
                    profileId: "p-an",
                    text: "/start",
                    entities: [{ type: "bot_command", offset: 0, length: 6 }],
                }),
                message("2", at, {
                    profileId: null,
                    text: words("seed.hello"),
                    buttons: [button(0, "seed.menu", "menu"), button(1, "seed.hours", "hours")],
                }),
            ],
        ),
        newChat(
            {
                id: TELEGRAM_GROUP_ID,
                type: "group",
                name: words("seed.groupName"),
                profileId: null,
                memberIds: ["p-an", "p-binh", "p-chi"],
            },
            [message("3", at, { profileId: "p-binh", text: words("seed.groupHello"), isSeen: false })],
        ),
    ]
}

/** The private chats a loaded file tells of; the ids of their messages go on from one chat to the next. */
const oldChats = (told: ReadonlyArray<OldConversation>): Array<TelegramChat> => {
    let count = 0
    return told
        .filter(({ on }) => on === "telegram")
        .map(({ personId, messages }) =>
            newChat(
                { id: telegramUserId(personId), type: "private", name: "", profileId: personId, memberIds: [personId] },
                messages.map(({ from, text, picture, at }) => {
                    count += 1
                    const id = String(count)
                    // the bot never got this picture, so it has no file of it
                    const photo =
                        picture === null
                            ? null
                            : {
                                  fileId: `old-${id}`,
                                  uniqueId: `old-${id}`,
                                  width: 0,
                                  height: 0,
                                  size: 0,
                                  url: picture,
                              }
                    return message(id, at, { profileId: from === "customer" ? personId : null, text, photo })
                }),
            ),
        )
}

const newBot = (now: Date, chats: Array<TelegramChat>): TelegramBot => ({
    id: "bot-1",
    chats,
    callbacks: [],
    commands: [],
    updates: [],
    files: [],
    webhook: { allowedUpdates: null, maxConnections: 40, hasCertificate: false, lastError: null },
    // the time as a start: after a reset the numbers go on above those an app has confirmed
    nextUpdateId: Math.floor(now.getTime() / SECOND_MS),
    pollId: null,
})

/** The data a shop starts with: its bot, with two chats at the built-in shop and those of the loaded file at another. */
export const telegramSeed: SimulationVendor<TelegramStore>["seed"] = (now, { content }) => ({
    bots: [newBot(now, content === "sample" ? sampleChats(now) : oldChats(content.conversations))],
})
