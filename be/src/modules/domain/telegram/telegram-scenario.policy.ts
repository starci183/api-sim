import {
    spoken,
    type ScenarioConnection,
    type ScenarioMoment,
    type ScenarioStepAt,
    type ScenarioWords,
    type ScenarioSpeech,
} from "@modules/domain/scenarios"
import type { TelegramPlace } from "./telegram-scenario.contracts"
import type { TelegramButton, TelegramMessage, TelegramStore } from "./telegram.contracts"

type Moment = ScenarioMoment<TelegramStore>

type Step = ScenarioStepAt<TelegramPlace>

const APP_TAKES_MS = 10_000
const APP_WRITES_MS = 30_000

/** The customer presses Start. */
export const telegramStarts = (title: ScenarioWords): Step => ({
    do: "start",
    title,
    input: ({ customer }) => ({ profileId: customer }),
})

/** The customer writes to the bot in private. */
export const telegramSays = (title: ScenarioWords, text: ScenarioSpeech): Step => ({
    do: "messages",
    title,
    input: ({ customer, trade }) => ({ profileId: customer, text: spoken(text, trade) }),
})

/** The customer blocks the bot, or unblocks it. */
export const telegramBlocks = (title: ScenarioWords, isBlocked: boolean): Step => ({
    do: "block",
    title,
    input: ({ customer }) => ({ profileId: customer, isBlocked }),
})

/** The app takes the updates of what the customer did last. */
export const telegramTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    taken: ({ state, since }) => !state.bots.some(({ updates }) => updates.some(({ at }) => at >= since)),
    withinMs: APP_TAKES_MS,
    title,
})

/** What the bot sent the customer in private. */
const sentTo = ({ state, customer }: Moment): Array<TelegramMessage> =>
    state.bots
        .flatMap(({ chats }) => chats)
        .filter(({ type, profileId }) => type === "private" && profileId === customer)
        .flatMap(({ messages }) => messages)
        .filter(({ profileId, service }) => profileId === null && service === null)

/** The first button the customer can press under the newest message that has one. */
const buttonOf = (moment: Moment): TelegramButton | undefined =>
    sentTo(moment)
        .findLast(({ buttons }) => buttons.some(({ kind }) => kind === "callback"))
        ?.buttons.find(({ kind }) => kind === "callback")

/** The bot writes to the customer; without an app these words, over these buttons, are shown as a sample. */
export const telegramReplies = (
    title: ScenarioWords,
    sample: ScenarioSpeech,
    buttons: ReadonlyArray<ScenarioSpeech> = [],
): Step => ({
    expect: "call",
    what: (moment) =>
        sentTo(moment).some((sent) => sent.at >= moment.since && (buttons.length === 0 || sent.buttons.length > 0)),
    heard: (moment) => sentTo(moment).findLast(({ at }) => at >= moment.since)?.text ?? "",
    withinMs: APP_WRITES_MS,
    title,
    sample: {
        do: "sample-answer",
        input: ({ customer, trade }) => ({
            profileId: customer,
            text: spoken(sample, trade),
            buttons: buttons.map((button) => spoken(button, trade)),
        }),
    },
})

/** The customer presses the first button of the newest message with buttons. */
export const telegramPresses = (title: ScenarioWords): Step => ({
    do: "press",
    title,
    input: (moment) => {
        const button = buttonOf(moment)
        return button ? { buttonId: button.id, profileId: moment.customer } : null
    },
})

/** The app answers the press, which stops the button from spinning. */
export const telegramAnswersPress = (title: ScenarioWords, sample: ScenarioSpeech): Step => ({
    expect: "call",
    what: ({ state, customer, since }) =>
        state.bots
            .flatMap(({ callbacks }) => callbacks)
            .some(({ profileId, at, answeredAt }) => profileId === customer && at >= since && answeredAt !== null),
    withinMs: APP_WRITES_MS,
    title,
    sample: {
        do: "sample-answer",
        input: ({ customer, trade }) => ({ profileId: customer, text: spoken(sample, trade) }),
    },
})

/** An app that asks with `getUpdates` needs no webhook address. */
export const isTelegramConnected = ({ state, webhookUrl }: ScenarioConnection<TelegramStore>): boolean =>
    webhookUrl !== "" || state.bots.some(({ pollId }) => pollId !== null)
