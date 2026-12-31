import { DEALER_WORDS, HOTEL_WORDS } from "./messages/scenario-trade.messages"
import type { ScenarioSpeech, ShopTrade } from "./scenarios.contracts"

/** Whether a kind holds one of these words, whole. */
const says = (kind: string, words: ReadonlyArray<string>): boolean => {
    const plain = ` ${kind
        .normalize("NFC")
        .toLowerCase()
        .replaceAll(/[^\p{L}\p{N}]+/gu, " ")} `
    return words.some((word) => plain.includes(` ${word} `))
}

/** What a shop trades in, read from the kind its owner wrote; goods while it says neither. */
export const tradeOf = (kind: string): ShopTrade => {
    if (says(kind, HOTEL_WORDS)) return "hotel"
    return says(kind, DEALER_WORDS) ? "dealer" : "goods"
}

/** The words of a line as somebody at a shop of this trade writes it. */
export const spoken = (line: ScenarioSpeech, trade: ShopTrade): string =>
    typeof line === "string" ? line : line[trade]

/** A line worded for each trade a shop of a story can have. */
export const perTrade = (goods: string, hotel: string, dealer: string): ScenarioSpeech => ({ goods, hotel, dealer })
