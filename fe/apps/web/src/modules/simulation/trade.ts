import type { DemoStory } from "@/modules/types"

/** What a shop trades in, as far as its quick lines and its stories differ. */
export type ShopTrade = "hotel" | "dealer" | "goods"

// The server reads the same kind with the same words (be/src/modules/domain/scenarios/messages/scenario-trade.messages.ts): change both together.
// A word that any trade uses, such as "showroom" or "dealer" alone, decides nothing.
const HOTEL = [/khách sạn|nhà nghỉ|lưu trú/iu, /\b(hotels?|hostels?|homestays?|resorts?|villas?)\b/iu]
const DEALER = [/ô tô|ôtô|xe hơi|đại lý xe/iu, /\b(cars?|auto|automotive|dealership)\b/iu]

/** The trade a shop says of itself in the words of its kind; null when it says none. */
export const tradeOf = (kind: string): ShopTrade | null => {
    if (kind.trim() === "") return null
    if (HOTEL.some((words) => words.test(kind))) return "hotel"
    return DEALER.some((words) => words.test(kind)) ? "dealer" : "goods"
}

/** The stories that are about one trade, by vendor and, for those over several vendors, by story; every other fits all. */
const VENDOR_TRADES: Readonly<Record<string, ShopTrade>> = {
    agoda: "hotel",
    booking: "hotel",
    expedia: "hotel",
    traveloka: "hotel",
    trip: "hotel",
    haravan: "goods",
    kiotviet: "goods",
    sapo: "goods",
}
const STORY_TRADES: Readonly<Record<string, ShopTrade>> = {
    "across-zalo-order": "goods",
    "across-facebook-order": "goods",
    "across-hotel-stay": "hotel",
    "across-car-deposit": "dealer",
    "zalo-order": "goods",
    "zalo-photo": "goods",
}

/** Whether a story is one a shop of this trade would live through; every story is while the trade is not known. */
export const fitsTrade = (story: Pick<DemoStory, "id" | "vendor">, trade: ShopTrade | null): boolean => {
    const own = STORY_TRADES[story.id] ?? VENDOR_TRADES[story.vendor]
    return trade === null || own === undefined || own === trade
}
