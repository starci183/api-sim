import { lodgingNewestOf } from "@modules/domain/lodging"
import { SCENARIO_APP_TAKES_MS, SCENARIO_APP_WRITES_MS, type ScenarioWords } from "@modules/domain/scenarios"
import type { ExpediaMoment, ExpediaStep } from "./expedia-scenario.contracts"

/** The newest reservation of the customer, which is what the story is about. */
export const expediaBookingFor = ({ state, customer }: ExpediaMoment): string | null =>
    lodgingNewestOf(state.reservations, customer)

/** The traveler books two nights. */
export const expediaBooks = (title: ScenarioWords): ExpediaStep => ({
    do: "book",
    title,
    input: ({ customer }) => ({ profileId: customer, nights: 2 }),
})

/** The traveler cancels their newest reservation. */
export const expediaCancels = (title: ScenarioWords): ExpediaStep => ({
    do: "cancel",
    title,
    input: (moment) => {
        const reservationId = expediaBookingFor(moment)
        return reservationId === null ? null : { reservationId }
    },
})

/** The traveler writes these words about their newest reservation. */
export const expediaSays = (title: ScenarioWords, text: string): ExpediaStep => ({
    do: "message",
    title,
    input: (moment) => {
        const reservationId = expediaBookingFor(moment)
        return reservationId === null ? null : { reservationId, text }
    },
})

/** The app takes the notifications of what was done last. */
export const expediaTakes = (title: ScenarioWords): ExpediaStep => ({
    expect: "delivery",
    what: "answered",
    withinMs: SCENARIO_APP_TAKES_MS,
    title,
})

/** Whether the property has written about the customer's reservation since something was last done. */
export const expediaHasReplied = (moment: ExpediaMoment): boolean => {
    const reservationId = expediaBookingFor(moment)
    return moment.state.threads.some(
        (thread) =>
            thread.reservationId === reservationId &&
            thread.messages.some(({ fromRole, createdAt }) => fromRole === "SUPPLIER" && createdAt >= moment.since),
    )
}

/** The app writes to the traveler. */
export const expediaReplies = (title: ScenarioWords): ExpediaStep => ({
    expect: "call",
    what: expediaHasReplied,
    withinMs: SCENARIO_APP_WRITES_MS,
    title,
})

/** The app confirms the newest reservation with its own code. */
export const expediaConfirms = (title: ScenarioWords): ExpediaStep => ({
    expect: "call",
    what: (moment: ExpediaMoment) =>
        moment.state.reservations.some(
            (held) => held.id === expediaBookingFor(moment) && held.confirmationCode !== null,
        ),
    withinMs: SCENARIO_APP_WRITES_MS,
    title,
})
