import {
    spoken,
    type ScenarioMoment,
    type ScenarioStepAt,
    type ScenarioWords,
    type ScenarioSpeech,
} from "@modules/domain/scenarios"
import type { MetaPlace } from "./meta-scenario.contracts"
import type { MetaComment, MetaPlatform, MetaState } from "./meta.contracts"

type Moment = ScenarioMoment<MetaState>

type Step = ScenarioStepAt<MetaPlace>

/** Where the posts of the Page are seen, on the phone of the preview. */
const PAGE_SCREEN = "facebook"

const APP_TAKES_MS = 10_000
const APP_WRITES_MS = 30_000

/** The newest post people can see on the Page. */
const postOf = ({ state }: Moment): string | null =>
    state.posts.find(({ platform, status }) => platform === "messenger" && status === "published")?.id ?? null

/** What the customer last commented on that post. */
const commentOf = (moment: Moment): MetaComment | undefined =>
    moment.state.posts
        .find(({ id }) => id === postOf(moment))
        ?.comments.findLast(({ profileId }) => profileId === moment.customer)

/** The customer writes to the shop. */
export const metaSays = (title: ScenarioWords, platform: MetaPlatform, text: ScenarioSpeech): Step => ({
    do: "messages",
    screen: platform,
    title,
    input: ({ customer, trade }) => ({ profileId: customer, platform, text: spoken(text, trade) }),
})

/** The customer comments under the newest post. */
export const metaComments = (title: ScenarioWords, message: ScenarioSpeech): Step => ({
    do: "comments",
    screen: PAGE_SCREEN,
    title,
    input: (moment) => {
        const postId = postOf(moment)
        return postId === null ? null : { profileId: moment.customer, postId, message: spoken(message, moment.trade) }
    },
})

/** The customer changes the words of that comment. */
export const metaEdits = (title: ScenarioWords, message: ScenarioSpeech): Step => ({
    do: "comments-edit",
    screen: PAGE_SCREEN,
    title,
    input: (moment) => {
        const comment = commentOf(moment)
        return comment ? { commentId: comment.id, message: spoken(message, moment.trade) } : null
    },
})

/** The app takes the webhooks of what the customer did last. */
export const metaTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})

/** What the shop wrote to the customer since something was last done; null while it wrote nothing. */
const wroteSince = ({ state, customer, since }: Moment, platform: MetaPlatform): string | null => {
    const message = state.conversations
        .filter((chat) => chat.profileId === customer && chat.platform === platform)
        .flatMap(({ messages }) => messages)
        .findLast(({ from, at }) => from === "page" && at >= since)
    return message ? (message.text ?? "") : null
}

/** The app writes to the customer; without an app these words are shown as a sample. */
export const metaReplies = (title: ScenarioWords, platform: MetaPlatform, sample: ScenarioSpeech): Step => ({
    expect: "call",
    what: (moment) => wroteSince(moment, platform) !== null,
    heard: (moment) => wroteSince(moment, platform) ?? "",
    withinMs: APP_WRITES_MS,
    screen: platform,
    title,
    sample: {
        do: "sample-answer",
        input: ({ customer, trade }) => ({ profileId: customer, platform, text: spoken(sample, trade) }),
    },
})

/** The app answers under the comment of the customer, where everybody reads it. */
export const metaAnswersComment = (title: ScenarioWords, sample: ScenarioSpeech): Step => ({
    expect: "call",
    what: (moment) => {
        const comment = commentOf(moment)
        if (!comment) return false
        return moment.state.posts
            .flatMap(({ comments }) => comments)
            .some((one) => one.profileId === null && one.parentId === comment.id && one.at >= moment.since)
    },
    withinMs: APP_WRITES_MS,
    screen: PAGE_SCREEN,
    title,
    sample: {
        do: "sample-answer",
        input: (moment) => {
            const comment = commentOf(moment)
            return comment
                ? { profileId: moment.customer, commentId: comment.id, text: spoken(sample, moment.trade) }
                : null
        },
    },
})
