import { PICTURE_MAX_URL_LENGTH } from "@modules/platform/simulation-vendor"
import { z } from "zod"

const TEXT_MAX = 10_000
const ID_MAX = 200
const PARAMS_MAX = 50
// read past the five Zalo allows, so that a sixth gets its own error
const BUTTONS_READ = 50

const id = z.string().max(ID_MAX)

/** A schema that reads a `T`. */
export type ZaloReader<T> = z.ZodType<T>

/** One picture or sticker of a media message, or the card that asks for the customer's information. */
export interface ZaloElementBody {
    /** `image` or `sticker`. */
    readonly media_type?: string | undefined
    /** From the upload, or a sticker id. */
    readonly attachment_id?: string | undefined
    /** A public picture address instead of an upload. */
    readonly url?: string | undefined
    /** Title of the card. */
    readonly title?: string | undefined
    /** Words of the card. */
    readonly subtitle?: string | undefined
    /** Picture of the card. */
    readonly image_url?: string | undefined
}

/** What a button that opens something carries. */
export interface ZaloButtonTargetBody {
    /** Address of `oa.open.url`. */
    readonly url?: string | undefined
    /** Words of `oa.open.sms`. */
    readonly content?: string | undefined
    /** Number of `oa.open.sms` and `oa.open.phone`. */
    readonly phone_code?: string | undefined
}

/** One button under a text. */
export interface ZaloButtonBody {
    /** Words on the button. */
    readonly title: string
    /** What a press does. */
    readonly type: string
    /** The text of a query, or what is opened. */
    readonly payload: string | ZaloButtonTargetBody
}

/** The payload of an attachment: elements, buttons, or the token of an uploaded file. */
export interface ZaloPayloadBody {
    /** `media` for pictures and stickers, `request_user_info` for the card; none beside buttons. */
    readonly template_type?: string | undefined
    /** The media, or the one card. */
    readonly elements?: ReadonlyArray<ZaloElementBody> | undefined
    /** The buttons under the text. */
    readonly buttons?: ReadonlyArray<ZaloButtonBody> | undefined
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

const words = z.string().max(TEXT_MAX)

const button = z.object({
    title: words,
    type: id,
    payload: z.union([
        words,
        z.object({ url: words.optional(), content: words.optional(), phone_code: id.optional() }),
    ]),
})

const element = z.object({
    media_type: id.optional(),
    attachment_id: id.optional(),
    url: z
        .url({ protocol: /^https?$/ })
        .max(TEXT_MAX)
        .optional(),
    title: words.optional(),
    subtitle: words.optional(),
    image_url: words.optional(),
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
                    buttons: z.array(button).max(BUTTONS_READ).optional(),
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

/** The `data` query of the two message lists. */
export interface ZaloMessageListQuery {
    /** Which customer; only the list of one chat reads it. */
    readonly user_id?: string | undefined
    /** 0 is the newest message. */
    readonly offset: number
    /** How many. */
    readonly count: number
}

/** The `data` query of the two message lists; Zalo asks for both numbers. */
export const zaloMessageListQuerySchema: ZaloReader<ZaloMessageListQuery> = z.object({
    user_id: id.optional(),
    offset: z.number().int().nonnegative(),
    count: z.number().int().positive(),
})

/** The read body of `POST /_sim/zalo/sign-in`. */
export interface ZaloSignInBody {
    /** Which permission page is answered. */
    readonly requestId: string
    /** Allow or refuse. */
    readonly allow: boolean
}

/** The body of `sign-in`. */
export const zaloSignInSchema: ZaloReader<ZaloSignInBody> = z.strictObject({
    requestId: id.meta({
        description: "The permission page the app opened.",
        "x-sim-source": "signInRequests",
    }),
    allow: z.boolean().meta({ description: "True allows the app, false refuses it." }),
})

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
    profileId: id.meta({
        description: "The customer who writes to the official account.",
        "x-sim-source": "profiles",
    }),
    kind: z
        .enum(["text", "image", "sticker", "file", "location"])
        .optional()
        .meta({ description: "What the message holds.", default: "text" }),
    text: z.string().max(TEXT_MAX).optional().meta({ description: "The words, or the sticker id of a sticker." }),
    // readPicture judges its bytes
    picture: z
        .string()
        .max(PICTURE_MAX_URL_LENGTH)
        .optional()
        .meta({ description: "With kind image: a JPEG or PNG as a data URL; a sample picture when absent." }),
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
    profileId: id.meta({
        description: "The customer.",
        "x-sim-source": "profiles",
    }),
    following: z.boolean().optional().meta({ description: "True follows, false unfollows.", default: true }),
})

/** The read body of `sample-answer`. */
export interface ZaloSampleBody {
    /** The customer written to. */
    readonly profileId: string
    /** The words. */
    readonly text: string
}

/** The body of `sample-answer`. */
export const zaloSampleSchema: ZaloReader<ZaloSampleBody> = z.strictObject({
    profileId: id.meta({ description: "The customer who is written to.", "x-sim-source": "profiles" }),
    text: z.string().min(1).max(TEXT_MAX).meta({ description: "The words of the sample." }),
})

/** The read body of `template-delivered`. */
export interface ZaloDeliveredBody {
    /** The template message. */
    readonly messageId: string
}

/** The body of `template-delivered`. */
export const zaloDeliveredSchema: ZaloReader<ZaloDeliveredBody> = z.strictObject({
    messageId: id.meta({
        description: "A template message the app sent.",
        "x-sim-source": "templateMessages",
    }),
})

/** The read body of `read`. */
export interface ZaloReadBody {
    /** Who reads. */
    readonly profileId: string
}

/** The body of `read`. */
export const zaloReadSchema: ZaloReader<ZaloReadBody> = z.strictObject({
    profileId: id.meta({ description: "The customer who opens the chat.", "x-sim-source": "profiles" }),
})

/** The read body of `press`. */
export interface ZaloPressBody {
    /** Who presses. */
    readonly profileId: string
    /** Which button. */
    readonly buttonId: string
}

/** The body of `press`. */
export const zaloPressSchema: ZaloReader<ZaloPressBody> = z.strictObject({
    profileId: id.meta({ description: "The customer who presses.", "x-sim-source": "profiles" }),
    buttonId: id.meta({
        description: "A query button under a message of the account.",
        "x-sim-source": "conversations.messages.buttons",
    }),
})

/** The read body of `share-info`. */
export interface ZaloShareInfoBody {
    /** Who shares. */
    readonly profileId: string
    /** Which card is answered. */
    readonly messageId: string
    /** The name. */
    readonly name: string
    /** The number. */
    readonly phone: string
    /** Province or city. */
    readonly city: string
    /** Ward or commune. */
    readonly ward: string
    /** House and street. */
    readonly address: string
    /** `dd/MM/yyyy`. */
    readonly birthday?: string | undefined
    /** Zalo has these two. */
    readonly gender?: "male" | "female" | undefined
}

const given = z.string().trim().min(1).max(ID_MAX)

/** The body of `share-info`. */
export const zaloShareInfoSchema: ZaloReader<ZaloShareInfoBody> = z.strictObject({
    profileId: id.meta({ description: "The customer who shares.", "x-sim-source": "profiles" }),
    messageId: id.meta({
        description: "A card that asks for the customer's information and has no answer yet.",
        "x-sim-source": "conversations.messages",
    }),
    name: given.meta({ description: "The name." }),
    phone: given.meta({ description: "The phone number." }),
    address: given.meta({ description: "House and street." }),
    ward: given.meta({ description: "Ward or commune." }),
    city: given.meta({ description: "Province or city." }),
    birthday: z
        .string()
        .max(10)
        .regex(/^\d{2}\/\d{2}\/\d{4}$/)
        .optional()
        .meta({ description: "The birthday, dd/MM/yyyy." }),
    gender: z.enum(["male", "female"]).optional().meta({ description: "The gender." }),
})
