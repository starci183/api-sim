import type { XmlNode } from "@modules/platform/xml"
import { lodgingName, lodgingNights } from "@modules/domain/lodging"
import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import { leaf, node, otaDocument } from "./traveloka-node.policy"
import type { TravelokaBooking, TravelokaState, TravelokaStay } from "./traveloka.contracts"

const TAX_PERCENT = 10
const HEADERS = { "content-type": "application/xml" }

const money = (amount: number): string => amount.toFixed(2)

const emit = (
    context: SimulationContext<TravelokaState>,
    type: string,
    document: string,
    address = "",
): SimulationDeliveryId =>
    context.emit({ type, payload: document, headers: HEADERS, ...(address === "" ? {} : { url: address }) })

const envelope = (context: SimulationContext<TravelokaState>): Record<string, string> => ({
    EchoToken: `t-${context.randomHex(8)}`,
    Version: "1.0",
    TimeStamp: context.now().toISOString(),
})

const provider = (context: SimulationContext<TravelokaState>): XmlNode =>
    node("TPA_Extensions", {}, [node("ProviderReference", { ProviderID: context.settings.values.providerId ?? "" })])

const total = (before: number, after: number): XmlNode =>
    node("Total", { CurrencyCode: "VND", AmountBeforeTax: money(before), AmountAfterTax: money(after) })

/** The stay priced: the room, the plan and the nights, with the price of one night before and after tax. */
const pricedOf = (context: SimulationContext<TravelokaState>, stay: TravelokaStay) => {
    const room = context.state.rooms.find((each) => each.roomTypeCode === stay.roomTypeCode)
    const plan = room?.ratePlans.find((each) => each.code === stay.ratePlanCode)
    const before = plan?.nightBeforeTax ?? 0
    const after = Math.round((before * (100 + TAX_PERCENT)) / 100)
    const nights = lodgingNights(stay.checkIn, stay.checkOut)
    return { room, plan, before, after, nights }
}

/** One `RoomStay`, one for each room of the booking. */
const roomStayNode = (context: SimulationContext<TravelokaState>, stay: TravelokaStay, index: number): XmlNode => {
    const { room, plan, before, after, nights } = pricedOf(context, stay)
    const span = { Start: stay.checkIn, End: nights.at(-1) ?? stay.checkIn }
    return node("RoomStay", { IndexNumber: String(index + 1) }, [
        node("RatePlans", {}, [
            node("RatePlan", { RatePlanCode: stay.ratePlanCode }, [
                node("RatePlanDescription", {}, [leaf("Text", plan?.name ?? "")]),
            ]),
        ]),
        node("RoomTypes", {}, [
            node("RoomType", { RoomTypeCode: stay.roomTypeCode }, [
                node("RoomDescription", { Name: room?.name ?? "" }),
            ]),
        ]),
        node("RoomRates", {}, [
            node("RoomRate", { NumberOfUnits: "1", RoomTypeCode: stay.roomTypeCode, RatePlanCode: stay.ratePlanCode }, [
                node(
                    "Rates",
                    {},
                    nights.map((date) =>
                        node("Rate", { RoomPricingType: "Per night", EffectiveDate: date, ExpireDate: date }, [
                            node("Base", { AmountBeforeTax: money(before), AmountAfterTax: money(after) }),
                        ]),
                    ),
                ),
            ]),
        ]),
        node("GuestCounts", {}, [node("GuestCount", { Count: String(stay.adults), AgeQualifyingCode: "10" })]),
        node("TimeSpan", span),
        total(before * nights.length, after * nights.length),
        node("BasicPropertyInfo", { HotelCode: context.state.hotel.hotelCode }),
        leaf("ResGuestRPHs", "1"),
    ])
}

/** The guest of a booking with what they ask of the hotel. */
const guestNode = (context: SimulationContext<TravelokaState>, booking: TravelokaBooking): XmlNode => {
    const { stay } = booking
    const person = context.profiles.find((profile) => profile.id === booking.profileId)
    const { given, family: surname } = lodgingName(person?.name ?? "")
    return node("ResGuest", { ResGuestRPH: "1" }, [
        node("Profiles", {}, [
            node("ProfileInfo", {}, [
                node("Profile", {}, [
                    node("Customer", {}, [
                        node("PersonName", {}, [leaf("GivenName", given), leaf("Surname", surname)]),
                        node("Telephone", { PhoneNumber: person?.phone ?? "" }),
                        leaf("Email", person?.email ?? ""),
                    ]),
                ]),
            ]),
        ]),
        ...(stay.request === ""
            ? []
            : [node("SpecialRequests", {}, [node("SpecialRequest", {}, [leaf("Text", stay.request)])])]),
    ])
}

/** One booking message: `ResStatus` is `Commit` or `Modify`, with the whole content. */
const reservation = (
    context: SimulationContext<TravelokaState>,
    booking: TravelokaBooking,
    status: "Commit" | "Modify",
): string => {
    const { stay } = booking
    const { before, after, nights } = pricedOf(context, stay)
    const rooms = stay.rooms
    const guest = guestNode(context, booking)
    const attributes = {
        ResStatus: status,
        CreateDateTime: booking.createdAt,
        ...(status === "Modify" ? { LastModifyDateTime: context.now().toISOString() } : {}),
    }
    return otaDocument("OTA_HotelResNotifRQ", envelope(context), [
        node("POS", {}, [
            node("Source", {}, [
                node("BookingChannel", { Type: "7" }, [
                    { ...leaf("CompanyName", "traveloka"), attributes: { Code: "traveloka" } },
                ]),
            ]),
        ]),
        node("HotelReservations", {}, [
            node("HotelReservation", attributes, [
                node(
                    "RoomStays",
                    {},
                    Array.from({ length: rooms }, (_, index) => roomStayNode(context, stay, index)),
                ),
                node("Services"),
                node("ResGuests", {}, [guest]),
                node("ResGlobalInfo", {}, [
                    node("HotelReservationIDs", {}, [
                        node("HotelReservationID", {
                            ResID_Type: "14",
                            ResID_Value: booking.id,
                            ResID_Source: "traveloka",
                        }),
                    ]),
                    total(before * nights.length * rooms, after * nights.length * rooms),
                ]),
                provider(context),
            ]),
        ]),
    ])
}

/** A new booking. */
export const travelokaBooked = (
    context: SimulationContext<TravelokaState>,
    booking: TravelokaBooking,
): SimulationDeliveryId => emit(context, "Commit", reservation(context, booking, "Commit"))

/** A changed booking, with its full new content. */
export const travelokaModified = (
    context: SimulationContext<TravelokaState>,
    booking: TravelokaBooking,
): SimulationDeliveryId => emit(context, "Modify", reservation(context, booking, "Modify"))

/** A cancelled booking. */
export const travelokaCancelled = (
    context: SimulationContext<TravelokaState>,
    booking: TravelokaBooking,
): SimulationDeliveryId => {
    const { TimeStamp, ...head } = envelope(context)
    const document = otaDocument("OTA_HotelResNotifRQ", head, [
        node("HotelReservations", {}, [
            node("HotelReservation", { ResStatus: "Cancel" }, [
                node("UniqueID", { Type: "14", ID: booking.id }),
                node("RoomStays", {}, [
                    node("RoomStay", {}, [node("BasicPropertyInfo", { HotelCode: context.state.hotel.hotelCode })]),
                ]),
                provider(context),
            ]),
        ]),
    ])
    return emit(context, "Cancel", document)
}

/** What a traveller looks at. */
export interface TravelokaLook {
    /** `YYYY-MM-DD`. */
    readonly checkIn: string
    /** `YYYY-MM-DD`. */
    readonly checkOut: string
    /** The room kind. */
    readonly roomTypeCode: string
    /** The rate plan. */
    readonly ratePlanCode: string
    /** Rooms wanted. */
    readonly rooms: number
    /** Adults per room. */
    readonly adults: number
}

/** The availability check, `OTA_HotelAvailRQ` as bare XML. */
export const travelokaLooked = (
    context: SimulationContext<TravelokaState>,
    look: TravelokaLook,
): SimulationDeliveryId => {
    const document = otaDocument("OTA_HotelAvailRQ", envelope(context), [
        node("AvailRequestSegments", {}, [
            node("AvailRequestSegment", { AvailReqType: "Room" }, [
                node("StayDateRange", { Start: look.checkIn, End: look.checkOut }),
                node("RatePlanCandidates", {}, [node("RatePlanCandidate", { RatePlanCode: look.ratePlanCode })]),
                node("RoomStayCandidates", {}, [
                    node("RoomStayCandidate", { RoomTypeCode: look.roomTypeCode, Quantity: String(look.rooms) }, [
                        node("GuestCounts", {}, [
                            node("GuestCount", { Count: String(look.adults), AgeQualifyingCode: "10" }),
                        ]),
                    ]),
                ]),
                node("HotelSearchCriteria", {}, [
                    node("Criterion", {}, [node("HotelRef", { HotelCode: context.state.hotel.hotelCode })]),
                ]),
            ]),
        ]),
    ])
    return emit(context, "AvailabilityCheck", document, context.settings.values.availabilityUrl ?? "")
}
