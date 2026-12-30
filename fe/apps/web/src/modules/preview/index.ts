import "server-only"
import { notFound } from "next/navigation"
import type { PreviewFilling, PreviewScreenId } from "@/modules/types"
import { readAgodaPreview } from "./agoda"
import { readBookingGuestPreview, readBookingPreview } from "./booking"
import { readDynamicsPreview } from "./dynamics365"
import { readFacebookPreview, readInstagramPreview, readMessengerPreview } from "./meta"
import { readZaloPreview } from "./zalo"

/** Who fills which screen; a vendor adds a line here and its phone on the page. */
const FILLINGS: Readonly<Partial<Record<PreviewScreenId, () => Promise<PreviewFilling>>>> = {
    zalo: readZaloPreview,
    messenger: readMessengerPreview,
    instagram: readInstagramPreview,
    facebook: readFacebookPreview,
    dynamics365: readDynamicsPreview,
    agoda: readAgodaPreview,
    booking: readBookingPreview,
    "booking-guest": readBookingGuestPreview,
}

/** What one screen of a preview is filled with, in the reader's language. */
export const readPreview = async (screen: PreviewScreenId): Promise<PreviewFilling> => {
    const fill = FILLINGS[screen]
    if (fill === undefined) notFound()
    return fill()
}
