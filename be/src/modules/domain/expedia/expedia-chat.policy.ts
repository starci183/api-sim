import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { ExpediaMessage, ExpediaReservation, ExpediaState, ExpediaThread } from "./expedia.contracts"
import { uuidFrom } from "./expedia-reservation.policy"
import { EXPEDIA_EVENTS, notify } from "./expedia-webhook.policy"

/** How long the moderation of a message of the property takes, in simulated time. */
const MODERATION_MS = 2000

/** The message and the notification it was announced with. */
export interface ExpediaPosted {
    /** The message. */
    readonly message: ExpediaMessage
    /** The queued `MessageReceived`, or null. */
    readonly deliveryId: SimulationDeliveryId
}

const payloadOf = (
    context: SimulationContext<ExpediaState>,
    thread: ExpediaThread,
    reservation: ExpediaReservation,
    message: ExpediaMessage,
): Record<string, unknown> => ({
    property_id: context.state.propertyId,
    message_thread_id: thread.id,
    message_id: message.id,
    message_type: message.type,
    from_role: message.fromRole,
    reservation_id: reservation.uuid,
})

/** The thread of a reservation; one that is missing is made, and the app hears of it. */
export const threadOf = (context: SimulationContext<ExpediaState>, reservation: ExpediaReservation): ExpediaThread => {
    const found = context.state.threads.find((candidate) => candidate.reservationId === reservation.id)
    if (found) return found
    const thread: ExpediaThread = {
        id: uuidFrom(context),
        reservationId: reservation.id,
        createdAt: context.now().toISOString(),
        messages: [],
    }
    context.state.threads.push(thread)
    notify(context, EXPEDIA_EVENTS.threadCreated, {
        property_id: context.state.propertyId,
        message_thread_id: thread.id,
        reservation_id: reservation.uuid,
    })
    return thread
}

/**
 * Writes a message into a thread and announces it. A message of the property is moderated first: it is accepted a moment
 * later, and the app hears of the change of its status.
 */
export const postMessage = (
    context: SimulationContext<ExpediaState>,
    reservation: ExpediaReservation,
    draft: Pick<ExpediaMessage, "fromRole" | "body" | "type">,
): ExpediaPosted => {
    const thread = threadOf(context, reservation)
    const isFromProperty = draft.fromRole === "SUPPLIER"
    const message: ExpediaMessage = {
        id: uuidFrom(context),
        ...draft,
        createdAt: context.now().toISOString(),
        reviewStatus: isFromProperty ? "IN_REVIEW" : "ACCEPTED",
    }
    thread.messages.push(message)
    const deliveryId = notify(context, EXPEDIA_EVENTS.message, payloadOf(context, thread, reservation, message))
    if (isFromProperty)
        context.after(MODERATION_MS, (later) => {
            const held = later.state.threads
                .flatMap((candidate) => candidate.messages)
                .find((candidate) => candidate.id === message.id)
            if (!held) return
            held.reviewStatus = "ACCEPTED"
            notify(later, EXPEDIA_EVENTS.messageAttributes, {
                ...payloadOf(later, thread, reservation, held),
                message_attributes: [{ attribute: "reviewStatus", value: held.reviewStatus }],
            })
        })
    return { message, deliveryId }
}
