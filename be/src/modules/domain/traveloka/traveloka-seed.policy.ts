import { numberFrom } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { TravelokaState } from "./traveloka.contracts"
import { TRAVELOKA_MESSAGES } from "./messages/traveloka.messages"

type Opening = Parameters<SimulationVendor["seed"]>[1]

type Shop = Opening["shop"]

const BUILT_IN_SHOP = "tiem-mau"
const BUILT_IN_HOTEL = "SIM-H1"
const HOTEL_DIGITS = 6

const words = (key: string): string => TRAVELOKA_MESSAGES.vi[key] ?? ""

/** Shows the shop as it is now: the hotel carries the shop's name and a code of its own. */
export const travelokaDress = (state: TravelokaState, { id, name }: Shop): void => {
    const hotelCode = id === BUILT_IN_SHOP ? BUILT_IN_HOTEL : `SIM-H${numberFrom(HOTEL_DIGITS, "traveloka-hotel", id)}`
    state.hotel = { hotelCode, name }
}

/** The data a hotel starts with: two rooms, no booking, nothing pushed. */
export const travelokaSeed = (_now: Date, { shop }: Opening): TravelokaState => {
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
    travelokaDress(state, shop)
    return state
}
