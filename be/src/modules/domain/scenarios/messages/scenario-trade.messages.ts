// The web app reads the same kind with the same words (fe/apps/web/src/modules/simulation/trade.ts): change both together.

/** The words by which a shop says it lets rooms, in either language, in small letters. */
export const HOTEL_WORDS: ReadonlyArray<string> = [
    "khách sạn",
    "nhà nghỉ",
    "lưu trú",
    "hotel",
    "hotels",
    "hostel",
    "hostels",
    "homestay",
    "homestays",
    "resort",
    "resorts",
    "villa",
    "villas",
]

/** The words by which a shop says it sells cars. A word that any trade uses, such as "showroom" or "dealer" alone, is not one. */
export const DEALER_WORDS: ReadonlyArray<string> = [
    "ô tô",
    "ôtô",
    "xe hơi",
    "đại lý xe",
    "car",
    "cars",
    "auto",
    "automotive",
    "dealership",
]
