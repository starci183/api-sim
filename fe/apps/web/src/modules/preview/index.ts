import "server-only"
import type { PreviewFilling, PreviewScreenId } from "@/modules/types"
import { readGooglePreview } from "./google"
import { readSepayPreview, readSepayShopPreview } from "./sepay"
import { readTiktokPreview } from "./tiktok"
import { readFacebookPreview, readInstagramPreview, readMessengerPreview } from "./meta"
import { readZaloPreview } from "./zalo"

/** Who fills which screen; a vendor adds a line here and its phone on the page. */
const FILLINGS: Readonly<Record<PreviewScreenId, () => Promise<PreviewFilling>>> = {
    zalo: readZaloPreview,
    sepay: readSepayPreview,
    "sepay-shop": readSepayShopPreview,
    google: readGooglePreview,
    tiktok: readTiktokPreview,
    messenger: readMessengerPreview,
    instagram: readInstagramPreview,
    facebook: readFacebookPreview,
}

/** What one screen of a preview is filled with, in the reader's language. */
export const readPreview = (screen: PreviewScreenId): Promise<PreviewFilling> => FILLINGS[screen]()
