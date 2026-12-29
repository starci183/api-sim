import { numberFrom } from "@modules/platform/primitives"
import { SEED_NAMES, type SimulationVendor } from "@modules/platform/simulation-vendor"
import type { TripState } from "./trip.contracts"
import { TRIP_MESSAGES } from "./messages/trip.messages"

type Opening = Parameters<SimulationVendor["seed"]>[1]

type Shop = Opening["shop"]

const BUILT_IN_HOTEL = "SIM-H1"
const DAY_MS = 86_400_000
const HOTEL_DIGITS = 6
/** The id of the booking a fresh hotel already has. */
const FIRST_BOOKING = "880000100"

const words = (key: string): string => TRIP_MESSAGES.vi[key] ?? ""

const day = (at: number): string => new Date(at).toISOString().slice(0, 10)

/** What the hotel is at Trip: its own name and the id that says whose call it is. */
export const TRIP_ACCOUNT: NonNullable<SimulationVendor["account"]> = {
    shows: [],
    fields: [
        {
            key: "hotelId",
            pattern: /^[A-Z0-9-]{3,20}$/,
            refusal: "A hotel id is 3 to 20 capital letters, digits or dashes.",
            initial: BUILT_IN_HOTEL,
            initialElsewhere: (shopId) => `SIM-H${numberFrom(HOTEL_DIGITS, "trip-hotel", shopId)}`,
            identity: true,
        },
    ],
    sample: { name: words("seed.hotelName") },
}

/** Shows the hotel as it is now, from the shop's account at Trip. */
export const tripDress = (state: TripState, _shop: Shop, place: Opening["place"]): void => {
    state.property = { hotelCode: place?.fields.hotelId ?? "", name: place?.name ?? "" }
}

/** The data a hotel starts with: two rooms, its IM account, and one confirmed booking in the sample. */
export const tripSeed = (now: Date, { shop, place, content }: Opening): TripState => {
    const at = now.getTime()
    const state: TripState = {
        property: { hotelCode: "", name: "" },
        imAccount: { accountName: "frontdesk.sim", accountType: 1 },
        rooms: [
            { roomTypeCode: "DLX", name: words("seed.roomDeluxe"), ratePlanCode: "BAR-BB", nightBeforeTax: 900_000 },
            { roomTypeCode: "TWN", name: words("seed.roomTwin"), ratePlanCode: "BAR-RO", nightBeforeTax: 750_000 },
        ],
        bookings:
            content === "sample"
                ? [
                      {
                          tripReservationId: FIRST_BOOKING,
                          profileId: "p-an",
                          guestName: SEED_NAMES["p-an"],
                          stay: {
                              checkIn: day(at + 7 * DAY_MS),
                              checkOut: day(at + 9 * DAY_MS),
                              rooms: 1,
                              adults: 2,
                              roomTypeCode: "DLX",
                              remark: "",
                          },
                          status: "Reserved",
                          supplierReservationId: "PMS-1001",
                          hotelConfirmationNo: "H-1001",
                          audit: null,
                          createdAt: new Date(at - DAY_MS).toISOString(),
                      },
                  ]
                : [],
        chats: [],
    }
    tripDress(state, shop, place)
    return state
}
