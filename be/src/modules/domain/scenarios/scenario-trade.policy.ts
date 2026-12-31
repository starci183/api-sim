import type { ScenarioSpeech, ShopTrade } from "./scenarios.contracts"

const HOTEL_KINDS = /hotel|hostel|resort|homestay|villa|khách sạn|nhà nghỉ/iu
const DEALER_KINDS = /\bcar\b|dealer|showroom|ô tô|ôtô|xe hơi|đại lý xe/iu

/** What a shop trades in, read from the kind its owner wrote; goods while it says neither. */
export const tradeOf = (kind: string): ShopTrade => {
    if (HOTEL_KINDS.test(kind)) return "hotel"
    return DEALER_KINDS.test(kind) ? "dealer" : "goods"
}

/** The words of a line as somebody at a shop of this trade writes it. */
export const spoken = (line: ScenarioSpeech, trade: ShopTrade): string =>
    typeof line === "string" ? line : line[trade]

/** A line worded for each trade a shop of a story can have. */
export const perTrade = (goods: string, hotel: string, dealer: string): ScenarioSpeech => ({ goods, hotel, dealer })
