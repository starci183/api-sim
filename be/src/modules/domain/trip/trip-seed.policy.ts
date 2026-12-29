import { numberFrom } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { TripState } from "./trip.contracts"
import { TRIP_MESSAGES } from "./messages/trip.messages"

type Opening = Parameters<SimulationVendor["seed"]>[1]

type Shop = Opening["shop"]

const BUILT_IN_SHOP = "tiem-mau"
const BUILT_IN_HOTEL = "SIM-H1"
const DAY_MS = 86_400_000
const HOTEL_DIGITS = 6
/** The id of the booking a fresh hotel already has. */
const FIRST_BOOKING = "880000100"

const words = (key: string): string => TRIP_MESSAGES.vi[key] ?? ""

const day = (at: number): string => new Date(at).toISOString().slice(0, 10)

/** Shows the shop as it is now: the hotel carries the shop's name and a code of its own. */
export const tripDress = (state: TripState, { id, name }: Shop): void => {
    const hotelCode = id === BUILT_IN_SHOP ? BUILT_IN_HOTEL : `SIM-H${numberFrom(HOTEL_DIGITS, "trip-hotel", id)}`
    state.property = { hotelCode, name }
}

/** The data a hotel starts with: two rooms, its IM account, and one confirmed booking in the sample. */
export const tripSeed = (now: Date, { shop, content }: Opening): TripState => {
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
    tripDress(state, shop)
    return state
}
