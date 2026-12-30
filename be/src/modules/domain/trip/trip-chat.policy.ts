import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { TripChat, TripMessage, TripState } from "./trip.contracts"

const HOUR_MS = 3_600_000
// the page says 12 or 24 hours; the simulator takes the longer
const PROPERTY_CHAT_MS = 24 * HOUR_MS
const GROUP_FIRST = 77_100
const MESSAGE_FIRST = 9000

/** True for a chat nobody can write in any more: closed, or opened by the property and never answered in time. */
export const tripChatGone = (chat: TripChat, now: number): boolean => {
    if (chat.closed) return true
    if (chat.openedBy !== "property" || chat.messages.some((message) => message.from === "Guest")) return false
    return now - Date.parse(chat.openedAt) > PROPERTY_CHAT_MS
}

/** The open chat of a guest about a booking, or a new one opened by `openedBy`. */
export const tripChatOf = (
    context: SimulationContext<TripState>,
    profileId: string,
    reservationId: string,
    openedBy: TripChat["openedBy"],
): TripChat => {
    const now = context.now()
    const found = context.state.chats.find(
        (chat) =>
            chat.profileId === profileId &&
            !tripChatGone(chat, now.getTime()) &&
            (reservationId === "" || chat.reservationId === reservationId),
    )
    if (found) return found
    const made: TripChat = {
        chatGroupId: `sim-cg-${context.nextNumber("chat", GROUP_FIRST)}`,
        profileId,
        guestName: context.profiles.find((each) => each.id === profileId)?.name ?? "",
        reservationId,
        openedBy,
        openedAt: now.toISOString(),
        closed: false,
        messages: [],
    }
    context.state.chats.unshift(made)
    return made
}

/** Adds one message to a chat. */
export const tripAddMessage = (
    context: SimulationContext<TripState>,
    chat: TripChat,
    message: Pick<TripMessage, "from" | "type" | "content">,
): TripMessage => {
    const made: TripMessage = {
        id: `sim-im-${context.nextNumber("message", MESSAGE_FIRST)}`,
        at: context.now().toISOString(),
        ...message,
    }
    chat.messages.push(made)
    return made
}
