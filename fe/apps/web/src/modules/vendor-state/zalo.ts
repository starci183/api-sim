import { z } from "zod"
import type { ZaloMessageKind } from "@/modules/types"

/** Where a sent place is. */
interface ZaloStatePlace {
    readonly latitude: number
    readonly longitude: number
}

/** One message of a chat with an Official Account, as Zalo's data holds it. */
export interface ZaloStateMessage {
    readonly id: string
    readonly from: "customer" | "oa"
    readonly kind: ZaloMessageKind
    readonly text: string | null
    readonly url: string | null
    readonly fileName: string | null
    readonly location: ZaloStatePlace | null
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
                    kind: z.enum(["text", "image", "sticker", "file", "location", "template"]),
                    text: z.string().nullable(),
                    url: z.string().nullable(),
                    fileName: z.string().nullable(),
                    location: z.object({ latitude: z.number(), longitude: z.number() }).nullable(),
                    at: z.string(),
                }),
            ),
        }),
    ),
    templateMessages: z.array(z.object({ id: z.string(), profileId: z.string(), text: z.string(), at: z.string() })),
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
            location: null,
        }))
    return {
        isFollowing: chat?.following ?? false,
        messages: [...(chat?.messages ?? []), ...cards].toSorted(
            (one, other) => Date.parse(one.at) - Date.parse(other.at),
        ),
    }
}
