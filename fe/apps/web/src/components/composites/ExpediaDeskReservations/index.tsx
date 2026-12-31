import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ExpediaBar } from "@/components/branches/ExpediaBar"
import { ExpediaStatus } from "@/components/leaves/ExpediaStatus"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import type { DeskSkinProps, ExpediaDeskData, ExpediaTab } from "@/modules/types"

/** The reservations of the property. */
interface ExpediaDeskReservationsProps {
    readonly data: ExpediaDeskData
    /** The list that was last chosen. */
    readonly kept: string | undefined
    readonly on: DeskSkinProps["on"]
}

const EMPTY: Readonly<Record<ExpediaTab, string>> = {
    upcoming: "noUpcoming",
    past: "noPast",
    cancelled: "noCancelled",
}

/** The reservation list: upcoming, past and cancelled. */
export const ExpediaDeskReservations = (props: ExpediaDeskReservationsProps): ReactElement => {
    const { data, on } = props
    const { words } = data
    const tab: ExpediaTab = props.kept === "past" || props.kept === "cancelled" ? props.kept : "upcoming"
    const rows = data.reservations.filter((each) => each.tab === tab)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <ExpediaBar title={words.reservations ?? ""} sub={data.property} />
            <div className="site-exp-desk__tabs">
                {(["upcoming", "past", "cancelled"] as const).map((id) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={tab === id}
                        onClick={() => on.keep("reservations", id)}
                    >
                        {words[id]}
                    </button>
                ))}
            </div>
            <div className="site-exp-desk__scroll">
                {rows.length === 0 ? (
                    <div className="site-exp-desk__empty">
                        <HotelGlyph name="bookings" size={72} />
                        {words[EMPTY[tab]]}
                    </div>
                ) : null}
                {rows.map((row) => (
                    <button
                        key={row.id}
                        type="button"
                        className="site-exp-desk__card site-exp-desk__booking"
                        onClick={() => on.openRow(row.id)}
                    >
                        <span>
                            <b>{row.guest}</b>
                            <ExpediaStatus text={row.statusText} tone={row.tone} />
                        </span>
                        <span>{`${row.checkIn} - ${row.checkOut}, ${row.nights}`}</span>
                        <span>
                            <span>{row.guests}</span>
                            <b>{row.total}</b>
                        </span>
                    </button>
                ))}
            </div>
        </Fragment>
    )
}
