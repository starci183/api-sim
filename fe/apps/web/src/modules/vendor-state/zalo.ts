import { z } from "zod"

/** One message of a chat with an Official Account, as Zalo's data holds it. */
export interface ZaloStateMessage {
    readonly id: string
    readonly from: "customer" | "oa"
    readonly kind: "text" | "image" | "sticker" | "file" | "location" | "template"
    readonly text: string | null
    readonly at: string
}

/** The chat of one person with the Official Account. */
interface ZaloStateChat {
    readonly isFollowing: boolean
    /** The oldest first. */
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
                    at: z.string(),
                }),
            ),
        }),
    ),
})

/** The chat of one person in Zalo's data; somebody who never wrote has an empty one. */
export const zaloChatOf = (data: unknown, profileId: string): ZaloStateChat => {
    const chat = STATE.safeParse(data).data?.conversations.find((each) => each.profileId === profileId)
    return { isFollowing: chat?.following ?? false, messages: chat?.messages ?? [] }
}
