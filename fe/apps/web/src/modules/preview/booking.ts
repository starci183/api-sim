import "server-only"
import { getTranslations } from "next-intl/server"
import { vendorPreviewHref } from "@/modules/routes"
import type { PreviewFilling } from "@/modules/types"

/** The two sides of a stay, each on its own address: the property's app and the guest's. */
const readSide = async (side: "hotel" | "guest"): Promise<PreviewFilling> => {
    const calls = await getTranslations("workbench.calls.booking")
    const sides = await getTranslations("workbench.sides.booking")
    const preview = vendorPreviewHref("booking")
    const reservations = "/hotels/ota/OTA_HotelRes"
    return {
        vendor: "booking",
        screens: {
            title: sides("label"),
            label: sides("label"),
            current: side,
            items: [
                { id: "hotel", label: sides("hotel"), href: preview },
                { id: "guest", label: sides("guest"), href: `${preview}/guest` },
            ],
        },
        // both sides act as the played guest: the hotel's side books for them, the guest's side is theirs
        desk: { jobs: [], skin: "phone", usesPlayed: true, ...(side === "guest" ? { start: "guest" } : {}) },
        quick: [{ id: "book", label: sides("book"), action: "book", body: {} }],
        calls: [
            { method: "POST", path: "/token-based-authentication", label: calls("token") },
            { method: "GET", path: `${reservations}Notif`, label: calls("newBookings") },
            { method: "GET", path: `${reservations}ModifyNotif`, label: calls("changedBookings") },
            { method: "POST", path: reservations, label: calls("acknowledge") },
            { method: "POST", path: "/hotels/xml/reservations", label: calls("newBookings") },
            { method: "GET", path: "/messaging/messages/latest", label: calls("latest") },
            { method: "GET", path: "/messaging", label: calls("conversations") },
            { method: "POST", path: "/messaging", label: calls("send") },
            { method: "GET", path: "/review-api", label: calls("reviews") },
            { method: "POST", path: "/review-api", label: calls("reply") },
        ],
    }
}

/** What stands beside the property's app. */
export const readBookingPreview = (): Promise<PreviewFilling> => readSide("hotel")

/** What stands beside the guest's side. */
export const readBookingGuestPreview = (): Promise<PreviewFilling> => readSide("guest")
