import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import { bookingData, bookingFailure } from "./booking-answer.policy"
import { bookingRoute } from "./booking-auth.policy"

const QUEUE_MAX = 100

type Context = SimulationContext<BookingStore>

/** The messages the app has not taken off the queue yet, the oldest first. */
const queued = ({ state }: Context) =>
    state.conversations
        .flatMap((conversation) =>
            conversation.messages.filter(({ isQueued }) => isQueued).map((message) => ({ conversation, message })),
        )
        .toSorted((left, right) => left.message.at.localeCompare(right.message.at))

const latest = (_: SimulationRequest, context: Context): SimulationResponse => {
    const messages = queued(context)
        .slice(0, QUEUE_MAX)
        .map(({ conversation, message }) => {
            const reservation = context.state.reservations.find(({ id }) => id === conversation.reservationId)
            const name = `${reservation?.guest.givenName ?? ""} ${reservation?.guest.surname ?? ""}`.trim()
            return {
                message_id: message.id,
                content: message.text,
                timestamp: message.at,
                attachment_ids: [],
                sender: {
                    participant_id: conversation.guestId,
                    metadata: { participant_type: "GUEST", name },
                },
                conversation: {
                    property_id: String(context.state.propertyId),
                    conversation_id: conversation.id,
                    conversation_reference: conversation.reservationId,
                    conversation_type: "reservation",
                },
            }
        })
    const data = { ok: true, number_of_messages: messages.length, timestamp: context.now().toISOString(), messages }
    return bookingData(context.now(), data)
}

const remove = ({ query }: SimulationRequest, context: Context): SimulationResponse => {
    const count = Number(query.get("number_of_messages"))
    if (!Number.isSafeInteger(count) || count < 1 || count > QUEUE_MAX)
        return bookingFailure(400, "number_of_messages must be 1 to 100", context.now())
    for (const { message } of queued(context).slice(0, count)) message.isQueued = false
    return bookingData(context.now(), { ok: true })
}

/** The queue of the newest guest messages; Booking.com ends it on 31 March 2027. */
export const BOOKING_QUEUE_ROUTES: ReadonlyArray<SimulationRoute<BookingStore>> = [
    bookingRoute("GET", "/messaging/messages/latest", latest),
    bookingRoute("PUT", "/messaging/messages", remove),
]
