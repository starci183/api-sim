import "server-only"
import type { PreviewFilling, PreviewScreenId, VendorCalls } from "@/modules/types"
import { readAgodaPreview } from "./agoda"
import { readExpediaPreview } from "./expedia"
import { readBookingGuestPreview, readBookingPreview } from "./booking"
import { readHaravanPreview } from "./haravan"
import { readSapoPreview } from "./sapo"
import { readDynamicsPreview } from "./dynamics365"
import { readTelegramPreview } from "./telegram"
import { readMisaPreview } from "./misa"
import { readKiotVietPreview } from "./kiotviet"
import { readFacebookPreview, readInstagramPreview, readMessengerPreview } from "./meta"
import { readSepayPreview, readSepayShopPreview } from "./sepay"
import { readWatchedPreview } from "./watched"
import { readTravelokaPreview } from "./traveloka"
import { readTripPreview } from "./trip"
import { readZaloPreview } from "./zalo"

/** Who fills which screen; a vendor adds a line here and its phone on the page. */
const FILLINGS: Readonly<Record<PreviewScreenId, () => Promise<PreviewFilling>>> = {
    telegram: readTelegramPreview,
    zalo: readZaloPreview,
    messenger: readMessengerPreview,
    instagram: readInstagramPreview,
    facebook: readFacebookPreview,
    sepay: readSepayPreview,
    "sepay-shop": readSepayShopPreview,
    google: () => readWatchedPreview("google"),
    tiktok: () => readWatchedPreview("tiktok"),
    haravan: readHaravanPreview,
    sapo: readSapoPreview,
    dynamics365: readDynamicsPreview,
    agoda: readAgodaPreview,
    expedia: readExpediaPreview,
    booking: readBookingPreview,
    "booking-guest": readBookingGuestPreview,
    trip: readTripPreview,
    traveloka: readTravelokaPreview,
    misa: readMisaPreview,
    kiotviet: readKiotVietPreview,
}

/** What one screen of a preview is filled with, in the reader's language. */
export const readPreview = (screen: PreviewScreenId): Promise<PreviewFilling> => FILLINGS[screen]()

/** What the calls of the app are named at every vendor, for a story that reaches several. */
export const readVendorCalls = async (): Promise<VendorCalls> => ({
    zalo: (await readPreview("zalo")).calls,
    meta: (await readPreview("messenger")).calls,
    telegram: (await readPreview("telegram")).calls,
    sepay: (await readPreview("sepay")).calls,
    google: (await readPreview("google")).calls,
    tiktok: (await readPreview("tiktok")).calls,
    dynamics365: (await readPreview("dynamics365")).calls,
    booking: (await readPreview("booking")).calls,
    kiotviet: (await readPreview("kiotviet")).calls,
    haravan: (await readPreview("haravan")).calls,
    sapo: (await readPreview("sapo")).calls,
    agoda: (await readPreview("agoda")).calls,
    expedia: (await readPreview("expedia")).calls,
    misa: (await readPreview("misa")).calls,
    trip: (await readPreview("trip")).calls,
    traveloka: (await readPreview("traveloka")).calls,
    // they simulate no API, so no app calls them
    ezcloud: [],
    ipos: [],
})
