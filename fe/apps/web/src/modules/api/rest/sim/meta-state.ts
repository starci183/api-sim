import { z } from "zod"
import type { MetaPhoneState, MetaPhoneView } from "@/modules/types"
import { getShopVendorView } from "./operations"

const attachment = z.object({ type: z.string(), url: z.string() })

const message = z.object({
    id: z.string(),
    from: z.enum(["customer", "page"]),
    text: z.string().nullable(),
    attachments: z.array(attachment),
    at: z.string(),
    deliveryId: z.string().nullable(),
    quickReplies: z.array(z.object({ title: z.string(), payload: z.string() })).optional(),
})

const conversation = z.object({
    id: z.string(),
    platform: z.enum(["messenger", "instagram"]),
    profileId: z.string(),
    messages: z.array(message),
    typingUntil: z.string().nullish(),
    seenByPageAt: z.string().nullish(),
})

const comment = z.object({
    id: z.string(),
    parentId: z.string().nullable(),
    profileId: z.string().nullable(),
    message: z.string(),
    hidden: z.boolean(),
    at: z.string(),
})

const post = z.object({
    id: z.string(),
    platform: z.enum(["messenger", "instagram"]),
    message: z.string(),
    attachments: z.array(attachment),
    status: z.string(),
    at: z.string(),
    likes: z.number(),
    likedBy: z.array(z.string()).optional(),
    comments: z.array(comment),
})

const metaState: z.ZodType<MetaPhoneState> = z.object({
    conversations: z.array(conversation),
    posts: z.array(post),
})

/** `GET /_sim/state/meta?shop=` as the phones read it; a state of another shape is read as none. */
export const getMetaPhoneView = (shop: string): Promise<MetaPhoneView> =>
    getShopVendorView("meta", shop).then((view) => ({
        state: metaState.safeParse(view.state).data,
        deliveries: view.deliveries,
    }))
