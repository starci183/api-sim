import { numberFrom } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { TravelokaState } from "./traveloka.contracts"
import { TRAVELOKA_MESSAGES } from "./messages/traveloka.messages"

type Opening = Parameters<SimulationVendor["seed"]>[1]

type Shop = Opening["shop"]

const BUILT_IN_HOTEL = "SIM-H1"
const HOTEL_DIGITS = 6

const words = (key: string): string => TRAVELOKA_MESSAGES.vi[key] ?? ""

/** What the hotel is at Traveloka: its own name and the id that says whose call it is. */
export const TRAVELOKA_ACCOUNT: NonNullable<SimulationVendor["account"]> = {
    shows: [],
    fields: [
        {
            key: "hotelId",
            pattern: /^[A-Z0-9-]{3,20}$/,
            refusal: "A hotel id is 3 to 20 capital letters, digits or dashes.",
            initial: BUILT_IN_HOTEL,
            initialElsewhere: (shopId) => `SIM-H${numberFrom(HOTEL_DIGITS, "traveloka-hotel", shopId)}`,
            identity: true,
        },
    ],
    sample: { name: words("seed.hotelName") },
}

/** Shows the hotel as it is now, from the shop's account at Traveloka. */
export const travelokaDress = (state: TravelokaState, _shop: Shop, place: Opening["place"]): void => {
    state.hotel = { hotelCode: place?.fields.hotelId ?? "", name: place?.name ?? "" }
}

/** The data a hotel starts with: two rooms, no booking, nothing pushed. */
export const travelokaSeed = (_now: Date, { shop, place }: Opening): TravelokaState => {
    const state: TravelokaState = {
        hotel: { hotelCode: "", name: "" },
        rooms: [
            {
                roomTypeCode: "501",
                name: words("seed.roomTwin"),
                ratePlans: [{ code: "9001", name: words("seed.planBreakfast"), nightBeforeTax: 800_000 }],
                adults: 2,
                children: 1,
            },
            {
                roomTypeCode: "502",
                name: words("seed.roomDouble"),
                ratePlans: [{ code: "9002", name: words("seed.planRoomOnly"), nightBeforeTax: 700_000 }],
                adults: 2,
                children: 0,
            },
        ],
        ari: [],
        bookings: [],
    }
    travelokaDress(state, shop, place)
    return state
}
