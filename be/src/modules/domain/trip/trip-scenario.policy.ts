import type { ScenarioMoment, ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { TripPlace } from "./trip-scenario.contracts"
import type { TripRepeatBody } from "./trip.schema"

type Moment = ScenarioMoment<TripPlace["state"]>

type Step = ScenarioStepAt<TripPlace>

const APP_TAKES_MS = 10_000
const APP_WRITES_MS = 30_000

/** The newest booking of the customer that still stands; null when there is none. */
const standing = ({ state, customer }: Moment): TripRepeatBody | null => {
    const booking = state.bookings.find((each) => each.profileId === customer && each.status !== "Cancelled")
    return booking ? { reservationId: booking.tripReservationId } : null
}

/** The customer books two nights. */
export const tripBooks = (title: ScenarioWords): Step => ({
    do: "book",
    title,
    input: ({ customer }) => ({ profileId: customer, roomTypeCode: "DLX", nights: 2 }),
})

/** The customer changes the newest booking to this many nights. */
export const tripChanges = (title: ScenarioWords, nights: number): Step => ({
    do: "change",
    title,
    input: (moment) => {
        const booking = standing(moment)
        return booking ? { ...booking, hard: true, nights } : null
    },
})

/** The customer cancels the newest booking. */
export const tripCancels = (title: ScenarioWords): Step => ({ do: "cancel", title, input: standing })

/** Trip.com sends the newest booking once more. */
export const tripResends = (title: ScenarioWords): Step => ({ do: "repeat", title, input: standing })

/** The customer writes these words. */
export const tripSays = (title: ScenarioWords, text: string): Step => ({
    do: "messages",
    title,
    input: ({ customer }) => ({ profileId: customer, text }),
})

/** The app takes the webhooks of what was done last. */
export const tripTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})

/** Whether the hotel has written to the customer since something was last done. */
export const tripHasReplied = ({ state, customer, since }: Moment): boolean =>
    state.chats
        .filter(({ profileId }) => profileId === customer)
        .some(({ messages }) => messages.some(({ from, at }) => from === "HotelCustomerService" && at >= since))

/** The app writes to the customer. */
export const tripReplies = (title: ScenarioWords): Step => ({
    expect: "call",
    what: tripHasReplied,
    withinMs: APP_WRITES_MS,
    title,
})
