import "server-only"
import { getTranslations } from "next-intl/server"
import type { NamedCall, PreviewFilling, QuickAct } from "@/modules/types"

const BASE = "/static/im/v2"

const callsOf = async (): Promise<ReadonlyArray<NamedCall>> => {
    const t = await getTranslations("workbench.calls.trip")
    return [
        { method: "POST", path: `${BASE}/sendHotelInstantMessage`, label: t("send") },
        { method: "POST", path: `${BASE}/createImChatGroup`, label: t("group") },
        { method: "POST", path: `${BASE}/setHotelImAccounts`, label: t("accounts") },
        { method: "POST", path: "/order/v2/json/reservationInfoNotify", label: t("report") },
        { method: "POST", path: "/order/v2/json/bookingAuditNotify", label: t("audit") },
    ]
}

/** What a traveller does with one press. */
const quickOf = async (): Promise<ReadonlyArray<QuickAct>> => {
    const t = await getTranslations("workbench.quick.trip")
    return [
        { id: "book", label: t("book"), action: "book", body: {} },
        { id: "message", label: t("message"), action: "messages", body: { text: t("text") } },
        { id: "breakfast", label: t("breakfast"), action: "messages", body: { text: t("breakfastText") } },
    ]
}

/** What stands beside Trip eBooking. */
export const readTripPreview = async (): Promise<PreviewFilling> => ({
    vendor: "trip",
    screens: null,
    // the quick calls are made for the played guest; the open booking holds the only jobs beside the app
    desk: { jobs: [], skin: "phone", usesPlayed: true, asideJobs: [] },
    quick: await quickOf(),
    calls: await callsOf(),
})
