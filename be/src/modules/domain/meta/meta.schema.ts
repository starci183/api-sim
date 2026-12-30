import { PICTURE_MAX_URL_LENGTH } from "@modules/platform/simulation-vendor"
import { z } from "zod"
import type { MetaSampleInput } from "./meta.contracts"

/**
 * The inputs of the Meta actions as schemas, for the action catalog. The actions read their input by hand
 * (`actions.policy.ts`), so the spec of the catalog holds these to what they accept.
 */

const TEXT_MAX = 2000
const ID_MAX = 200
const LIST_MAX = 100

const id = z.string().max(ID_MAX)
const words = z.string().max(TEXT_MAX)

const profileId = id.meta({
    description: "The person acting.",
    "x-sim-source": "profiles",
})
const pageId = id.optional().meta({
    description: "The Page; the first one when absent.",
    "x-sim-source": "pages",
})
const platform = z
    .enum(["messenger", "instagram"])
    .optional()
    .meta({ description: "Messenger or Instagram.", default: "messenger" })
const conversationId = id.meta({
    description: "The conversation.",
    "x-sim-source": "conversations",
})
const commentId = id.meta({
    description: "The comment.",
    "x-sim-source": "posts.comments",
})

/** The input of `messages`. */
export const metaMessageSchema: z.ZodType = z.object({
    profileId,
    platform,
    pageId,
    text: words.optional().meta({ description: "The words of the message; needed without image." }),
    image: z.boolean().optional().meta({ description: "Sends a picture with the message.", default: false }),
    picture: z
        .string()
        .max(PICTURE_MAX_URL_LENGTH)
        .optional()
        .meta({ description: "With image: a JPEG or PNG as a data URL; a sample picture when absent." }),
    quickReply: words
        .optional()
        .meta({ description: "The payload of the quick reply tapped; the webhook carries it." }),
})

/** The input of `read`. */
export const metaReadSchema: z.ZodType = z.object({ conversationId })

/** The input of `block`. */
export const metaBlockSchema: z.ZodType = z.object({
    conversationId,
    blocked: z.boolean().optional().meta({ description: "False unblocks.", default: true }),
})

/** The input of `sample-answer`. */
export const metaSampleSchema: z.ZodType<MetaSampleInput> = z.object({
    profileId,
    platform,
    commentId: commentId.optional(),
    text: words.min(1).meta({ description: "The words of the sample." }),
})

/** The input of `comments`. */
export const metaCommentSchema: z.ZodType = z.object({
    profileId,
    postId: id.meta({
        description: "A published post.",
        "x-sim-source": "posts",
    }),
    message: words.meta({ description: "The words of the comment." }),
    parentId: id.optional().meta({
        description: "The comment replied to; a top comment when absent.",
        "x-sim-source": "posts.comments",
    }),
})

/** The input of `comments-edit`. */
export const metaCommentEditSchema: z.ZodType = z.object({
    commentId,
    message: words.meta({ description: "The new words." }),
})

/** The input of `comments-delete`. */
export const metaCommentDeleteSchema: z.ZodType = z.object({ commentId })

/** The input of `comments-reply`. */
export const metaCommentReplySchema: z.ZodType = z.object({
    commentId,
    message: words.meta({ description: "The words of the Page's reply." }),
})

/** The input of `comments-hide`. */
export const metaCommentHideSchema: z.ZodType = z.object({
    commentId,
    hidden: z.boolean().optional().meta({ description: "True hides, false shows again.", default: true }),
})

/** The input of `posts`. */
export const metaPostSchema: z.ZodType = z.object({
    message: words.meta({ description: "The words of the post." }),
    platform,
    pageId,
    image: z
        .boolean()
        .optional()
        .meta({ description: "Adds a sample picture; Instagram always has one.", default: false }),
    picture: z
        .string()
        .max(PICTURE_MAX_URL_LENGTH)
        .optional()
        .meta({ description: "With image: a JPEG or PNG as a data URL; a sample picture when absent." }),
})

/** The input of `likes`. */
export const metaLikeSchema: z.ZodType = z.object({
    profileId,
    postId: id.meta({ description: "A published post.", "x-sim-source": "posts" }),
})

/** The input of `leads`. */
export const metaLeadSchema: z.ZodType = z.object({
    profileId,
    formId: id.optional().meta({
        description: "The lead form; the first one when absent.",
        "x-sim-source": "leadForms",
    }),
})

/** The input of `sign-in`. */
export const metaSignInSchema: z.ZodType = z.object({
    requestId: id.meta({
        description: "The sign-in page the app opened.",
        "x-sim-source": "signInRequests",
    }),
    allow: z.boolean().meta({ description: "True allows the app, false refuses it." }),
    profileId: id.optional().meta({
        description: "Who signs in; needed to allow.",
        "x-sim-source": "profiles",
    }),
    pageIds: z
        .array(id.meta({ "x-sim-source": "pages" }))
        .max(LIST_MAX)
        .optional()
        .meta({ description: "The Pages ticked; every Page when absent." }),
    scopes: z
        .array(
            id.meta({
                "x-sim-source": "signInRequests.scopes",
            }),
        )
        .max(LIST_MAX)
        .optional()
        .meta({ description: "The permissions ticked; all the app asked for when absent." }),
})

/** The input of `verify`: nothing. */
export const metaVerifySchema: z.ZodType = z.object({})
