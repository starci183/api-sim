import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { TELEGRAM_MESSAGES } from "./messages/telegram.messages"
import { MESSAGES_KEPT, newChat } from "./telegram-chat.policy"
import { OLD_FILE } from "./telegram-file.policy"
import { telegramUserId } from "./telegram-identity.policy"
import type { TelegramBot, TelegramChat, TelegramMessage, TelegramPhoto, TelegramStore } from "./telegram.contracts"
import { TELEGRAM_GROUP_ID } from "./telegram.templates"

type ShopContent = Exclude<Parameters<SimulationVendor["seed"]>[1]["content"], "sample">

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

/** The side of an old picture: a file of a shop does not say how large its pictures are. */
const OLD_SIDE = 512

/** An old picture, shown from its address; its bytes stay with the pictures of the shop. */
const oldPhoto = (picture: string, number: number): TelegramPhoto => ({
    fileId: `${OLD_FILE}${number}`,
    uniqueId: `sim_old_${number}`,
    width: OLD_SIDE,
    height: OLD_SIDE,
    size: 0,
    url: picture,
})

/** The private chats a shop already had; messages are numbered over all of them. */
const oldChats = (conversations: ShopContent["conversations"]): Array<TelegramChat> => {
    let number = 0
    return conversations
        .filter(({ on }) => on === "telegram")
        .map(({ personId, messages }) =>
            newChat(
                {
                    id: telegramUserId(personId),
                    type: "private",
                    name: "",
                    profileId: personId,
                    memberIds: [personId],
                },
                messages.slice(-MESSAGES_KEPT).map(({ from, text, picture, at }) => {
                    number += 1
                    return message(String(number), at, {
                        profileId: from === "customer" ? personId : null,
                        text,
                        photo: picture === null ? null : oldPhoto(picture, number),
                    })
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

/** The data a shop starts with: its bot, with the chats of the sample or those the shop already had. */
export const telegramSeed: SimulationVendor<TelegramStore>["seed"] = (now, { content }) => ({
    bots: [newBot(now, content === "sample" ? sampleChats(now) : oldChats(content.conversations))],
})
