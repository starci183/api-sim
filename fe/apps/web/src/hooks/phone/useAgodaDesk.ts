"use client"

import { useFormatter, useTranslations } from "next-intl"
import { useProfiles, useShops, useVendorView } from "@/hooks/sim"
import type { AgodaDeskRow } from "@/modules/types"
import { agodaBookingsOf, type AgodaStateBooking } from "@/modules/vendor-state"
import { useArrivals } from "./useArrivals"

const STATUS: Readonly<Record<string, "booked" | "changed" | "cancelled">> = {
    ConfirmBooking: "booked",
    AmendBooking: "changed",
    CancelBooking: "cancelled",
}

const TONES: Readonly<Record<"booked" | "changed" | "cancelled", AgodaDeskRow["tone"]>> = {
    booked: "success",
    changed: "warning",
    cancelled: "danger",
}

/** What the hotel's desk holds. */
export interface AgodaDeskRead {
    readonly rows: ReadonlyArray<AgodaDeskRow>
    /** The row has moved in; it does not move again. */
    readonly settle: (id: string) => void
}

/** The bookings of the shop on screen at Agoda, the newest first. */
export const useAgodaDesk = (): AgodaDeskRead => {
    const t = useTranslations("workbench.desk.agoda")
    const format = useFormatter()
    const { shop } = useShops()
    const { view } = useVendorView("agoda")
    const profiles = useProfiles()
    const bookings = agodaBookingsOf(view?.state)
    const arrivals = useArrivals(
        shop?.id ?? "",
        bookings?.map((booking) => booking.id),
    )
    const dayOf = (day: string): string => format.dateTime(new Date(`${day}T12:00:00Z`), { dateStyle: "medium" })
    const rowOf = (booking: AgodaStateBooking): AgodaDeskRow => {
        const status = STATUS[booking.status] ?? "booked"
        const guest = profiles.profiles?.find((each) => each.id === booking.profileId)?.name ?? booking.profileId
        const said = booking.last === null ? "" : t(`said.${booking.last.sender}`, { text: booking.last.content })
        return {
            id: booking.id,
            title: t("title", { number: booking.id, guest }),
            detail: t("detail", {
                arrival: dayOf(booking.arrival),
                departure: dayOf(booking.departure),
                adults: String(booking.adults),
            }),
            note: said === "" && booking.acknowledge === 0 ? t("unacknowledged") : said,
            status: t(`status.${status}`),
            tone: TONES[status],
            isNew: arrivals.isNew(booking.id),
        }
    }
    return { rows: (bookings ?? []).map((booking) => rowOf(booking)), settle: arrivals.settle }
}
