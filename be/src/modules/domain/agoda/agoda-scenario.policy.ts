import type { ScenarioMoment, ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { AgodaPlace } from "./agoda-scenario.contracts"

type Moment = ScenarioMoment<AgodaPlace["state"]>

type Step = ScenarioStepAt<AgodaPlace>

const APP_TAKES_MS = 10_000
const APP_WRITES_MS = 30_000

/** The newest booking of the customer, which is what the story is about. */
export const agodaBookingFor = ({ state, customer }: Moment): string | null =>
    state.bookings.find(({ profileId }) => profileId === customer)?.id ?? null

/** The guest books two nights. */
export const agodaBooks = (title: ScenarioWords): Step => ({
    do: "book",
    title,
    input: ({ customer }) => ({ profileId: customer, nights: 2 }),
})

/** The guest cancels their newest booking. */
export const agodaCancels = (title: ScenarioWords): Step => ({
    do: "cancel",
    title,
    input: (moment) => {
        const bookingId = agodaBookingFor(moment)
        return bookingId === null ? null : { bookingId }
    },
})

/** The guest writes these words about their newest booking. */
export const agodaSays = (title: ScenarioWords, text: string): Step => ({
    do: "messages",
    title,
    input: (moment) => {
        const bookingId = agodaBookingFor(moment)
        return bookingId === null ? null : { bookingId, text }
    },
})

/** The app takes the webhooks of what was done last. */
export const agodaTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})

/** Whether the hotel has written about the customer's booking since something was last done. */
export const agodaHasReplied = (moment: Moment): boolean => {
    const bookingId = agodaBookingFor(moment)
    return moment.state.conversations.some(
        (conversation) =>
            conversation.bookingId === bookingId &&
            conversation.messages.some(({ sender, at }) => sender === "property" && at >= moment.since),
    )
}

/** The app writes to the guest. */
export const agodaReplies = (title: ScenarioWords): Step => ({
    expect: "call",
    what: agodaHasReplied,
    withinMs: APP_WRITES_MS,
    title,
})
