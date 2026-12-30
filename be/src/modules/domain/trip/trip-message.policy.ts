import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { tripError, tripOk } from "./trip-answer.policy"
import { tripBody } from "./trip-body.policy"
import { tripAddMessage, tripChatGone, tripChatOf } from "./trip-chat.policy"
import { tripRoute } from "./trip-route.policy"
import type { TripState } from "./trip.contracts"
import { tripAccountsSchema, tripCreateGroupSchema, tripSendSchema, type TripInstantMessage } from "./trip.schema"

const TEXT_BYTES = 5120
const ACCOUNTS_PER_CALL = 10
const DAY_MS = 86_400_000
const CHAT_DAYS_AFTER = 3
/** 18:00 on the third day after check-out, taken as the hotel's time, UTC+7. */
const CUTOFF_MS = 11 * 3_600_000

/** Why a message body is not accepted, or null. */
const faultOf = ({ type, content }: TripInstantMessage): SimulationResponse | null => {
    const has = (key: "text" | "url" | "thumbUrl" | "title"): boolean => (content[key] ?? "") !== ""
    const isWhole =
        (type === 0 && has("text")) ||
        (type === 1 && has("url") && has("thumbUrl")) ||
        (type === 2 && has("title") && has("url"))
    if (!isWhole) return tripError("BM000010", "The content does not fit the message type")
    const text = type === 0 ? (content.text ?? "") : ""
    return Buffer.byteLength(text) > TEXT_BYTES ? tripError("BM000010", "The text is over 5 KB") : null
}

const send = (request: SimulationRequest, context: SimulationContext<TripState>): SimulationResponse => {
    const read = tripBody(request, tripSendSchema)
    if ("refusal" in read) return read.refusal
    const { chatGroup, sender, instantMessage, languageCode } = read.body
    if (chatGroup.hotelCode !== context.state.property.hotelCode) return tripError("CB1001", "Unknown hotel code")
    if (context.state.imAccount === null) return tripError("BM000012", "No IM account is set for the hotel")
    if (sender.accountName !== context.state.imAccount.accountName)
        return tripError("BM000007", "Unknown eBooking account")
    const chat = context.state.chats.find((each) => each.chatGroupId === chatGroup.chatGroupId)
    if (!chat) return tripError("BM000010", "Unknown chat group")
    if (tripChatGone(chat, context.now().getTime())) return tripError("BM000020", "Chat group expired")
    const fault = faultOf(instantMessage)
    if (fault) return fault
    const made = {
        from: "HotelCustomerService",
        type: instantMessage.type,
        content: { ...instantMessage.content },
    } as const
    const message = tripAddMessage(context, chat, made)
    return tripOk({ languageCode, result: { instantMessageId: message.id } })
}

const createGroup = (request: SimulationRequest, context: SimulationContext<TripState>): SimulationResponse => {
    const read = tripBody(request, tripCreateGroupSchema)
    if ("refusal" in read) return read.refusal
    const { chatGroup, sender, languageCode } = read.body
    if (chatGroup.hotelCode !== context.state.property.hotelCode) return tripError("CB1001", "Unknown hotel code")
    if (context.state.imAccount?.accountName !== sender.accountName)
        return tripError("BM000007", "Unknown eBooking account")
    const booking = context.state.bookings.find((each) => each.tripReservationId === chatGroup.reservationId)
    if (!booking) return tripError("BM000010", "Unknown booking")
    if (booking.status !== "Reserved") return tripError("BM000021", "The booking is not confirmed")
    const until = Date.parse(`${booking.stay.checkOut}T00:00:00Z`) + CHAT_DAYS_AFTER * DAY_MS + CUTOFF_MS
    if (context.now().getTime() > until) return tripError("BM000015", "A chat can no longer be started")
    const chat = tripChatOf(context, booking.profileId, booking.tripReservationId, "property")
    return tripOk({ languageCode, result: { chatGroupId: chat.chatGroupId } })
}

const setAccounts = (request: SimulationRequest, context: SimulationContext<TripState>): SimulationResponse => {
    const read = tripBody(request, tripAccountsSchema)
    if ("refusal" in read) return read.refusal
    const { operationType, accounts, languageCode } = read.body
    if (accounts.length > ACCOUNTS_PER_CALL) return tripError("CB1008", "At most 10 accounts in one call")
    const results = accounts.map(({ hotelCode, accountName, accountType }) => {
        const item = { hotelCode, accountName }
        if (hotelCode !== context.state.property.hotelCode)
            return { ...item, code: "CB1001", message: "Unknown hotel code" }
        if (operationType === 0) context.state.imAccount = { accountName, accountType }
        else if (context.state.imAccount?.accountName === accountName) context.state.imAccount = null
        else return { ...item, code: "BM000007", message: "Unknown eBooking account" }
        return { ...item, code: "0", message: "Success" }
    })
    return tripOk({ languageCode, results })
}

/** The three chat calls of the partner. */
export const TRIP_MESSAGE_ROUTES: ReadonlyArray<SimulationRoute<TripState>> = [
    tripRoute("/static/im/v2/sendHotelInstantMessage", send),
    tripRoute("/static/im/v2/createImChatGroup", createGroup),
    tripRoute("/static/im/v2/setHotelImAccounts", setAccounts),
]
