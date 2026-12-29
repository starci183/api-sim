import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { AgodaBooking, AgodaConversation, AgodaMessage, AgodaMessageDraft, AgodaState } from "./agoda.contracts"

const DAY_MS = 86_400_000
/** The write window ends this long after the departure. */
const WINDOW_DAYS = 14
/** A guest who writes opens the thread for this long from that moment. */
const GUEST_DAYS = 7
/** The first id of a sequence; the sample holds these numbers. */
export const AGODA_FIRST = { booking: 800_900_100, conversation: 700_100_200, message: 600_500_400 } as const

/** The end of the write window of a stay. */
export const writableUntilOf = (departure: string): string =>
    new Date(Date.parse(`${departure}T00:00:00.000Z`) + WINDOW_DAYS * DAY_MS).toISOString()

/** The thread of a booking, made empty when there is none yet. */
export const conversationOf = (context: SimulationContext<AgodaState>, booking: AgodaBooking): AgodaConversation => {
    const found = context.state.conversations.find((candidate) => candidate.bookingId === booking.id)
    if (found) return found
    const made: AgodaConversation = {
        id: String(context.nextNumber("conversation", AGODA_FIRST.conversation)),
        bookingId: booking.id,
        writableUntil: writableUntilOf(booking.departure),
        unread: { property: 0, guest: 0 },
        messages: [],
    }
    context.state.conversations.push(made)
    return made
}

/** Writes a message and moves the counters and the window as the sender does. */
export const addMessage = (
    context: SimulationContext<AgodaState>,
    conversation: AgodaConversation,
    draft: AgodaMessageDraft,
): AgodaMessage => {
    const now = context.now()
    const message: AgodaMessage = {
        id: String(context.nextNumber("message", AGODA_FIRST.message)),
        sender: draft.sender,
        type: "free_text",
        content: draft.content,
        at: now.toISOString(),
        attachmentIds: draft.attachmentIds ?? [],
        deliveryId: null,
    }
    conversation.messages.push(message)
    if (draft.sender === "property") {
        conversation.unread.property = 0
        conversation.unread.guest += 1
    } else conversation.unread.property += 1
    if (draft.sender === "guest") {
        const extended = new Date(now.getTime() + GUEST_DAYS * DAY_MS).toISOString()
        if (extended > conversation.writableUntil) conversation.writableUntil = extended
    }
    return message
}
