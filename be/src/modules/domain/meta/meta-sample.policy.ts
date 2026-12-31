import { MetaErrorCode } from "./errors/meta.error"
import type { SimulationActionResult, SimulationContext } from "@modules/platform/simulation-vendor"
import { addComment, findComment } from "./comments.policy"
import { actionInput } from "./errors.policy"
import { conversationOf, messageId } from "./messages.policy"
import type { MetaMessage, MetaSampleInput, MetaState } from "./meta.contracts"
import { metaSampleSchema } from "./meta.schema"

const underComment = (context: SimulationContext<MetaState>, commentId: string, message: string) => {
    const place = findComment(context.state, commentId)
    if (!place) throw actionInput(`There is no comment "${commentId}".`, MetaErrorCode.CommentMissing)
    return addComment(context, place.post, { parentId: commentId, profileId: null, message })
}

const inChat = (context: SimulationContext<MetaState>, input: MetaSampleInput): MetaMessage => {
    const { profileId, platform = "messenger", text } = input
    const [page] = context.state.pages
    if (!page || !context.profiles.some(({ id }) => id === profileId))
        throw actionInput(`There is no profile "${profileId}".`, MetaErrorCode.ProfileMissing)
    const message: MetaMessage = {
        id: messageId(context, platform),
        from: "page",
        text,
        attachments: [],
        at: context.now().toISOString(),
        deliveredAt: null,
        readAt: null,
        commentId: null,
        deliveryId: null,
        isSample: true,
    }
    conversationOf(context, page, platform, profileId).messages.push(message)
    return message
}

/**
 * The simulator answers a customer in the place of an app that is not there, in the chat or under a comment. No webhook tells
 * of it, and it is refused once an app is connected: a sample must never pass for the app's own answer.
 */
export const metaSampleAnswer = (input: unknown, context: SimulationContext<MetaState>): SimulationActionResult => {
    const parsed = metaSampleSchema.safeParse(input)
    if (!parsed.success)
        throw actionInput('Send {"profileId": text, "platform"?: text, "commentId"?: text, "text": text}.')
    if (context.settings.webhookUrl !== "")
        throw actionInput("An app is connected here; it answers by itself.", MetaErrorCode.AppConnected)
    const { commentId, text } = parsed.data
    const result = commentId === undefined ? inChat(context, parsed.data) : underComment(context, commentId, text)
    return { deliveryIds: [], result }
}
