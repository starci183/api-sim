import "server-only"
import type { PreviewFilling, PreviewScreenId } from "@/modules/types"
import { readTelegramPreview } from "./telegram"
import { readZaloPreview } from "./zalo"

/** Who fills which screen; a vendor adds a line here and its phone on the page. */
const FILLINGS: Readonly<Record<PreviewScreenId, () => Promise<PreviewFilling>>> = {
    telegram: readTelegramPreview,
    zalo: readZaloPreview,
}

/** What one screen of a preview is filled with, in the reader's language. */
export const readPreview = (screen: PreviewScreenId): Promise<PreviewFilling> => FILLINGS[screen]()
