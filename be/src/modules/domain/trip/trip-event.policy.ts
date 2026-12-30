import { lodgingName, lodgingNights } from "@modules/domain/lodging"
import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import { tripEncrypted } from "./trip-guest.policy"
import type { TripBooking, TripChat, TripMessage, TripState } from "./trip.contracts"
import { TRIP_MESSAGES } from "./messages/trip.messages"

const LANGUAGE = "en-US"
const TAX_PERCENT = 10

/** The address of one call, absent for the one address of the app. */
interface TripAddress {
    /** Its own address. */
    readonly url?: string
}

/** Where one kind of call goes: its own address of the setup, else the one address of the app. */
const addressOf = (context: SimulationContext<TripState>, key: string): TripAddress => {
    const own = context.settings.values[key] ?? ""
    return own === "" ? {} : { url: own }
}

const emit = (
    context: SimulationContext<TripState>,
    type: string,
    key: string,
    payload: object,
): SimulationDeliveryId => context.emit({ type, payload, ...addressOf(context, key) })

/** A person and the two parts of the name. */
interface TripGuest {
    /** The person, when there is one. */
    readonly person: SimulationContext<TripState>["profiles"][number] | undefined
    /** The given name. */
    readonly firstName: string
    /** The family name. */
    readonly lastName: string
}

/** The given and family name of a person, as Trip.com sends them: the last word of a Vietnamese name is the given one. */
const namesOf = (context: SimulationContext<TripState>, profileId: string): TripGuest => {
    const person = context.profiles.find((profile) => profile.id === profileId)
    const { given, family } = lodgingName(person?.name ?? "")
    return { person, firstName: given, lastName: family }
}

/** The two fields Trip.com sends encrypted; one the person has no value for is left out. */
const guestFields = (context: SimulationContext<TripState>, person: TripGuest["person"]): Record<string, string> => {
    const userName = context.settings.values.accountName ?? ""
    const fields = { guestPhone: person?.phone ?? "", guestEmail: person?.email ?? "" }
    return Object.fromEntries(
        Object.entries(fields)
            .filter(([, value]) => value !== "")
            .map(([name, value]) => [name, tripEncrypted(value, userName)]),
    )
}

/**
 * The body of a booking or a change of it: the whole booking. The guest's phone and e-mail travel encrypted, as at Trip.com.
 */
const bookingBody = (context: SimulationContext<TripState>, booking: TripBooking, reservationType: string): object => {
    const { stay, profileId } = booking
    const room = context.state.rooms.find((each) => each.roomTypeCode === stay.roomTypeCode)
    const nightBefore = room?.nightBeforeTax ?? 0
    const nightAfter = Math.round((nightBefore * (100 + TAX_PERCENT)) / 100)
    const nights = lodgingNights(stay.checkIn, stay.checkOut)
    const { person, firstName, lastName } = namesOf(context, profileId)
    return {
        languageCode: LANGUAGE,
        tripReservationId: booking.tripReservationId,
        reservationType,
        hotelCode: context.state.property.hotelCode,
        stay: { checkIn: stay.checkIn, checkOut: stay.checkOut },
        numberOfUnits: stay.rooms,
        occupancyPerRoom: stay.adults,
        adultPerRoom: stay.adults,
        childPerRoom: 0,
        occupancies: [{ type: "AD", firstName, lastName, roomIndex: 0 }],
        roomTypeCode: stay.roomTypeCode,
        tripRoomNames: [{ languageCode: LANGUAGE, content: room?.name ?? stay.roomTypeCode }],
        ratePlanCode: room?.ratePlanCode ?? "",
        rateCategory: "Prepay",
        currency: "VND",
        totalBeforeTax: nightBefore * nights.length * stay.rooms,
        totalAfterTax: nightAfter * nights.length * stay.rooms,
        dailyRates: nights.map((date) => ({
            periodStartDate: date,
            periodEndDate: date,
            rateBeforeTax: nightBefore,
            rateAfterTax: nightAfter,
            mealCount: stay.adults,
        })),
        lastArrivalTime: "22:00",
        contactInfo: {
            tripEmail: "ota@example.test",
            tripPhone: "000-0000",
            tripContact: "Trip.com International",
            guestContact: person?.name ?? "",
            guestName: { firstName, lastName },
            ...guestFields(context, person),
            ...(stay.remark === "" ? {} : { remarkFromGuest: stay.remark }),
        },
        paymentInfo: { whoCollect: "Trip" },
    }
}

/** `bookingCreateRQ`. */
export const tripCreated = (context: SimulationContext<TripState>, booking: TripBooking): SimulationDeliveryId =>
    emit(context, "bookingCreateRQ", "bookingUrl", bookingBody(context, booking, "new"))

/** `bookingModifyRQ`, soft or hard; the simulator sends the full booking for both. */
export const tripChanged = (
    context: SimulationContext<TripState>,
    booking: TripBooking,
    isHard: boolean,
): SimulationDeliveryId =>
    emit(context, "bookingModifyRQ", "modifyUrl", {
        ...bookingBody(context, booking, isHard ? "HardModify" : "SoftModify"),
        previousReservationId: booking.tripReservationId,
    })

/** How a booking is cancelled. */
export interface TripCancelTerms {
    /** What the guest pays. */
    readonly penalty: number
    /** True when customer service cancels outside the policy. */
    readonly outsidePolicy: boolean
}

/** `bookingCancelRQ`. */
export const tripCancelled = (
    context: SimulationContext<TripState>,
    booking: TripBooking,
    { penalty, outsidePolicy }: TripCancelTerms,
): SimulationDeliveryId =>
    emit(context, "bookingCancelRQ", "cancelUrl", {
        languageCode: LANGUAGE,
        tripReservationId: booking.tripReservationId,
        supplierReservationId: booking.supplierReservationId,
        hotelCode: context.state.property.hotelCode,
        cancellationReason: TRIP_MESSAGES.vi["seed.cancelReason"] ?? "",
        penalty,
        currency: "VND",
        ...(outsidePolicy ? { outRuleDetails: { cancelType: "Special", cancelDesc: "Outside the policy" } } : {}),
    })

/** `sendGuestInstantMessage`: a message of the guest, or the notice that the chat was closed. */
export const tripGuestMessage = (
    context: SimulationContext<TripState>,
    chat: TripChat,
    message: TripMessage,
): SimulationDeliveryId =>
    emit(context, "sendGuestInstantMessage", "messageUrl", {
        languageCode: LANGUAGE,
        instantMessage: { id: message.id, type: String(message.type), content: message.content },
        sender:
            message.from === "Guest"
                ? { accountName: `traveller_sim_${chat.profileId}`, role: "Guest" }
                : { role: "TripCustomerService" },
        receivers: [{ accountName: context.state.imAccount?.accountName ?? "", role: "HotelCustomerService" }],
        chatGroup: {
            hotelCode: context.state.property.hotelCode,
            chatGroupId: chat.chatGroupId,
            ...(chat.reservationId === "" ? {} : { reservationId: chat.reservationId }),
        },
    })
