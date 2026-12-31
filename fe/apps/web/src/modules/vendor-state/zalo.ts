import { z } from "zod"
import type { ZaloMessageKind } from "@/modules/types"

/** One button under a message, with its type as Zalo names it. */
interface ZaloStateButton {
    readonly id: string
    readonly title: string
    readonly type: string
    readonly data: string
}

/** One message of a chat with an Official Account, as Zalo's data holds it. */
interface ZaloStateMessage {
    readonly id: string
    readonly from: "customer" | "oa"
    readonly kind: ZaloMessageKind
    readonly text: string | null
    readonly url: string | null
    readonly fileName: string | null
    readonly title: string | null
    readonly buttons: ReadonlyArray<ZaloStateButton>
    readonly isAnswered: boolean
    /** The person looked at it; what they wrote themselves counts as seen. */
    readonly isSeen: boolean
    /** The simulator wrote it in the place of an app. */
    readonly isSample: boolean
    readonly at: string
}

/** The chat of one person with the Official Account. */
interface ZaloStateChat {
    readonly isFollowing: boolean
    /** The oldest first; a template message stands among them by the time it was sent. */
    readonly messages: ReadonlyArray<ZaloStateMessage>
}

const STATE = z.object({
    conversations: z.array(
        z.object({
            profileId: z.string(),
            following: z.boolean(),
            messages: z.array(
                z.object({
                    id: z.string(),
                    from: z.enum(["customer", "oa"]),
                    kind: z.enum(["text", "image", "sticker", "file", "location", "template", "request"]),
                    text: z.string().nullable(),
                    url: z.string().nullable(),
                    fileName: z.string().nullable(),
                    title: z.string().nullish(),
                    buttons: z
                        .array(z.object({ id: z.string(), title: z.string(), type: z.string(), data: z.string() }))
                        .optional(),
                    hidden: z.boolean().optional(),
                    answeredAt: z.string().nullish(),
                    seenAt: z.string().nullish(),
                    at: z.string(),
                    isSample: z.boolean().optional(),
                }),
            ),
        }),
    ),
    templateMessages: z.array(
        z.object({ id: z.string(), profileId: z.string().nullable(), text: z.string(), at: z.string() }),
    ),
})

/** The chat of one person in Zalo's data; somebody who never wrote may still have template messages, sent to their number. */
export const zaloChatOf = (data: unknown, profileId: string): ZaloStateChat => {
    const state = STATE.safeParse(data).data
    const chat = state?.conversations.find((each) => each.profileId === profileId)
    const cards = (state?.templateMessages ?? [])
        .filter((card) => card.profileId === profileId)
        .map(({ id, text, at }) => ({
            id,
            text,
            at,
            from: "oa" as const,
            kind: "template" as const,
            url: null,
            fileName: null,
            title: null,
            buttons: [],
            isAnswered: false,
            // Zalo reports that such a message arrived, and never that it was looked at
            isSeen: true,
            isSample: false,
        }))
    const said = (chat?.messages ?? [])
        // what a button sent without showing it stands in no chat
        .filter((message) => message.hidden !== true)
        .map((message) => ({
            id: message.id,
            from: message.from,
            kind: message.kind,
            text: message.text,
            url: message.url,
            fileName: message.fileName,
            at: message.at,
            title: message.title ?? null,
            buttons: message.buttons ?? [],
            isAnswered: typeof message.answeredAt === "string",
            isSeen: message.from === "customer" || message.seenAt !== null,
            isSample: message.isSample === true,
        }))
    return {
        isFollowing: chat?.following ?? false,
        messages: [...said, ...cards].toSorted((one, other) => Date.parse(one.at) - Date.parse(other.at)),
    }
}
