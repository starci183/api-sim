import { PICTURE_MAX_URL_LENGTH } from "@modules/platform/simulation"
import { z } from "zod"

const TEXT_MAX = 10_000
const ID_MAX = 200
const PARAMS_MAX = 50

const id = z.string().max(ID_MAX)

/** A schema that reads a `T`. */
export type ZaloReader<T> = z.ZodType<T>

/** One picture or sticker of a media message. */
export interface ZaloElementBody {
    /** `image` or `sticker`. */
    readonly media_type: string
    /** From the upload, or a sticker id. */
    readonly attachment_id?: string | undefined
    /** A public picture address instead of an upload. */
    readonly url?: string | undefined
}

/** The payload of an attachment: media elements, or the token of an uploaded file. */
export interface ZaloPayloadBody {
    /** `media` for pictures and stickers. */
    readonly template_type?: string | undefined
    /** The media. */
    readonly elements?: ReadonlyArray<ZaloElementBody> | undefined
    /** The token of an uploaded file. */
    readonly token?: string | undefined
}

/** An attachment of a consultation message. */
export interface ZaloAttachmentBody {
    /** `template` or `file`. */
    readonly type: string
    /** What it carries. */
    readonly payload: ZaloPayloadBody
}

/** The message of a consultation send. */
export interface ZaloContentBody {
    /** The text. */
    readonly text?: string | undefined
    /** The attachment. */
    readonly attachment?: ZaloAttachmentBody | undefined
}

/** Who a message goes to. */
export interface ZaloRecipientBody {
    /** The customer's id for this account. */
    readonly user_id: string
}

/** The body of `message/cs`. */
export interface ZaloSendBody {
    /** Who it goes to. */
    readonly recipient: ZaloRecipientBody
    /** What it says. */
    readonly message: ZaloContentBody
}

const element = z.object({
    media_type: id,
    attachment_id: id.optional(),
    url: z
        .url({ protocol: /^https?$/ })
        .max(TEXT_MAX)
        .optional(),
})

/** The body of `message/cs`. */
export const zaloSendSchema: ZaloReader<ZaloSendBody> = z.object({
    recipient: z.object({ user_id: id }),
    message: z.object({
        text: z.string().max(TEXT_MAX).optional(),
        attachment: z
            .object({
                type: id,
                payload: z.object({
                    template_type: id.optional(),
                    elements: z.array(element).max(1).optional(),
                    token: id.optional(),
                }),
            })
            .optional(),
    }),
})

/** The body of a template send; every field is checked by hand so each gets its own error code. */
export interface ZaloTemplateBody {
    /** The phone, `84` first. */
    readonly phone?: string | undefined
    /** Which template. */
    readonly template_id?: string | number | undefined
    /** The parameters. */
    readonly template_data?: Readonly<Record<string, string | number>> | undefined
    /** The sender's own reference. */
    readonly tracking_id?: string | undefined
}

/** The body of a template send. */
export const zaloTemplateSchema: ZaloReader<ZaloTemplateBody> = z.object({
    phone: id.optional(),
    template_id: z.union([id, z.number()]).optional(),
    template_data: z
        .record(id, z.union([z.string().max(TEXT_MAX), z.number()]))
        .refine((data) => Object.keys(data).length <= PARAMS_MAX)
        .optional(),
    tracking_id: id.optional(),
})

/** The `data` query of the user calls. */
export interface ZaloUserQuery {
    /** Which customer. */
    readonly user_id?: string | undefined
    /** The first of the list. */
    readonly offset?: number | undefined
    /** How many. */
    readonly count?: number | undefined
}

/** The `data` query of the user calls. */
export const zaloUserQuerySchema: ZaloReader<ZaloUserQuery> = z.object({
    user_id: id.optional(),
    offset: z.number().int().nonnegative().optional(),
    count: z.number().int().positive().max(50).optional(),
})

/** The read body of `POST /_sim/zalo/sign-in`. */
export interface ZaloSignInBody {
    /** Which permission page is answered. */
    readonly requestId: string
    /** Allow or refuse. */
    readonly allow: boolean
}

/** The body of `sign-in`. */
export const zaloSignInSchema: ZaloReader<ZaloSignInBody> = z.strictObject({ requestId: id, allow: z.boolean() })

/** The read body of `messages`. */
export interface ZaloMessageBody {
    /** Who writes. */
    readonly profileId: string
    /** What it holds; text when absent. */
    readonly kind?: "text" | "image" | "sticker" | "file" | "location" | undefined
    /** The text, or a sticker id. */
    readonly text?: string | undefined
    /** With `image`: a real picture as a `data:` URL; the sample picture when absent. */
    readonly picture?: string | undefined
}

/** The body of `messages`. */
export const zaloMessageSchema: ZaloReader<ZaloMessageBody> = z.strictObject({
    profileId: id,
    kind: z.enum(["text", "image", "sticker", "file", "location"]).optional(),
    text: z.string().max(TEXT_MAX).optional(),
    // readPicture judges its bytes
    picture: z.string().max(PICTURE_MAX_URL_LENGTH).optional(),
})

/** The read body of `follow`. */
export interface ZaloFollowBody {
    /** Who. */
    readonly profileId: string
    /** Follow when absent. */
    readonly following?: boolean | undefined
}

/** The body of `follow`. */
export const zaloFollowSchema: ZaloReader<ZaloFollowBody> = z.strictObject({
    profileId: id,
    following: z.boolean().optional(),
})

/** The read body of `template-delivered`. */
export interface ZaloDeliveredBody {
    /** The template message. */
    readonly messageId: string
}

/** The body of `template-delivered`. */
export const zaloDeliveredSchema: ZaloReader<ZaloDeliveredBody> = z.strictObject({ messageId: id })
