import "server-only"
import type { PreviewFilling, PreviewScreenId } from "@/modules/types"
import { readDynamicsPreview } from "./dynamics365"
import { readFacebookPreview, readInstagramPreview, readMessengerPreview } from "./meta"
import { readZaloPreview } from "./zalo"

/** Who fills which screen; a vendor adds a line here and its phone on the page. */
const FILLINGS: Readonly<Record<PreviewScreenId, () => Promise<PreviewFilling>>> = {
    zalo: readZaloPreview,
    messenger: readMessengerPreview,
    instagram: readInstagramPreview,
    facebook: readFacebookPreview,
    dynamics365: readDynamicsPreview,
}

/** What one screen of a preview is filled with, in the reader's language. */
export const readPreview = (screen: PreviewScreenId): Promise<PreviewFilling> => FILLINGS[screen]()
