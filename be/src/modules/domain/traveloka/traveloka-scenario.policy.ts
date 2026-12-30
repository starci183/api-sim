import type { ScenarioMoment, ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { TravelokaPlace } from "./traveloka-scenario.contracts"
import type { TravelokaBookingBody } from "./traveloka.schema"

type Moment = ScenarioMoment<TravelokaPlace["state"]>

type Step = ScenarioStepAt<TravelokaPlace>

const APP_TAKES_MS = 10_000
const APP_WRITES_MS = 30_000

/** The two rooms of the hotel. */
export type TravelokaRoomCode = "501" | "502"

/** Whether the hotel has stopped the sale of some night of a room. */
export const travelokaStopped = ({ state }: Pick<Moment, "state">, room: TravelokaRoomCode): boolean =>
    state.ari.some((row) => row.roomTypeCode === room && (row.closed || row.bookingLimit === 0))

/** The newest booking of the customer that still stands; null when there is none. */
const standing = ({ state, customer }: Moment): TravelokaBookingBody | null => {
    const booking = state.bookings.find((each) => each.profileId === customer && each.status !== "Cancel")
    return booking ? { bookingId: booking.id } : null
}

/** The customer books two nights; passed over when the hotel no longer sells the room. */
export const travelokaBooks = (title: ScenarioWords, room: TravelokaRoomCode): Step => ({
    do: "book",
    title,
    input: (moment) =>
        travelokaStopped(moment, room) ? null : { profileId: moment.customer, roomTypeCode: room, nights: 2 },
})

/** The customer looks at a room, and Traveloka asks the hotel. */
export const travelokaLooks = (title: ScenarioWords, room: TravelokaRoomCode): Step => ({
    do: "check-availability",
    title,
    input: ({ customer }) => ({ profileId: customer, roomTypeCode: room, nights: 2 }),
})

/** The customer changes the newest booking to this many nights. */
export const travelokaChanges = (title: ScenarioWords, nights: number): Step => ({
    do: "change",
    title,
    input: (moment) => {
        const booking = standing(moment)
        return booking ? { ...booking, nights } : null
    },
})

/** The customer cancels the newest booking. */
export const travelokaCancels = (title: ScenarioWords): Step => ({ do: "cancel", title, input: standing })

/** The app takes the webhooks of what was done last. */
export const travelokaTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})

/** The app pushes that the room is no longer sold. */
export const travelokaCloses = (title: ScenarioWords, room: TravelokaRoomCode): Step => ({
    expect: "call",
    what: (moment) => travelokaStopped(moment, room),
    withinMs: APP_WRITES_MS,
    title,
})
