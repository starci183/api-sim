import { z } from "zod"
import type { MetaChatApp, MetaPhoneConversation, MetaPhonePost } from "@/modules/types"

const attachment = z.object({ type: z.string(), url: z.string() })

const STATE = z.object({
    pages: z.array(z.object({ id: z.string() })),
    conversations: z.array(
        z.object({
            id: z.string(),
            platform: z.enum(["messenger", "instagram"]),
            profileId: z.string(),
            messages: z.array(
                z.object({
                    id: z.string(),
                    from: z.enum(["customer", "page"]),
                    text: z.string().nullable(),
                    attachments: z.array(attachment),
                    at: z.string(),
                    isSample: z.boolean().optional(),
                    quickReplies: z.array(z.object({ title: z.string(), payload: z.string() })).optional(),
                }),
            ),
            typingUntil: z.string().nullish(),
            seenByPageAt: z.string().nullish(),
        }),
    ),
    posts: z.array(
        z.object({
            id: z.string(),
            platform: z.enum(["messenger", "instagram"]),
            message: z.string(),
            attachments: z.array(attachment),
            status: z.string(),
            at: z.string(),
            likes: z.number(),
            likedBy: z.array(z.string()).optional(),
            comments: z.array(
                z.object({
                    id: z.string(),
                    parentId: z.string().nullable(),
                    profileId: z.string().nullable(),
                    message: z.string(),
                    hidden: z.boolean(),
                    at: z.string(),
                }),
            ),
        }),
    ),
})

/** The Page the state is of, which is another for each shop. */
export const metaPageIdOf = (data: unknown): string | undefined => STATE.safeParse(data).data?.pages[0]?.id

/** The thread of one person in one chat app; nothing while they never wrote or the data is not read. */
export const metaThreadOf = (data: unknown, app: MetaChatApp, personId: string): MetaPhoneConversation | undefined =>
    STATE.safeParse(data).data?.conversations.find((each) => each.platform === app && each.profileId === personId)

/** The posts of Facebook and of Instagram; nothing until the data is read. */
export const metaPostsOf = (data: unknown): ReadonlyArray<MetaPhonePost> | undefined =>
    STATE.safeParse(data).data?.posts
