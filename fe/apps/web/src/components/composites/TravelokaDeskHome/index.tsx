import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { HotelUnplayed } from "@/components/leaves/HotelUnplayed"
import type { DeskSkinProps, TravelokaDeskData } from "@/modules/types"

/** The home of TERA, on arrivals or on departures. */
interface TravelokaDeskHomeProps {
    readonly data: TravelokaDeskData
    readonly side: "checkIn" | "checkOut"
    readonly on: DeskSkinProps["on"]
}

/** The guests of the side on show, or what is said when nobody comes or goes. */
const stayingOf = (
    data: TravelokaDeskData,
    side: TravelokaDeskHomeProps["side"],
    open: (id: string) => void,
): ReactElement => {
    const { words } = data
    const rows = side === "checkIn" ? data.arriving : data.leaving
    if (rows.length === 0)
        return (
            <div className="tera-desk__empty">
                <HotelGlyph name="bed" size={72} />
                {side === "checkIn" ? words.noCheckIn : words.noCheckOut}
            </div>
        )
    return (
        <div>
            {rows.map((booking) => (
                <button key={booking.id} type="button" className="tera-desk__row" onClick={() => open(booking.id)}>
                    <span>
                        {booking.guest}
                        {booking.request === "" ? null : <span className="tera-desk__chip">{words.request}</span>}
                    </span>
                    <span className="tera-desk__grey">{booking.room}</span>
                </button>
            ))}
        </div>
    )
}

/** The Operations home of TERA. */
export const TravelokaDeskHome = (props: TravelokaDeskHomeProps): ReactElement => {
    const { data, side, on } = props
    const { words } = data
    const list = (kind: string): void => {
        on.go("list")
        on.openKind(kind)
    }
    const open = (id: string): void => {
        list("bookings")
        on.openRow(id)
    }
    const boxes = [
        ["home", words.checkIn, data.arriving.length],
        ["home-out", words.checkOut, data.leaving.length],
    ] as const
    return (
        <Fragment reason="external: TERA">
            <header className="tera-desk__header" data-status-bar="light">
                <div className="tera-desk__hotel">
                    {data.hotel}
                    <span className="tera-desk__profile">
                        <HotelUnplayed icon={<HotelGlyph name="avatar" size={36} />} notice={words.notPlayed ?? ""} />
                    </span>
                </div>
                <div className="tera-desk__switch">
                    <HotelUnplayed label={words.insights ?? ""} notice={words.notPlayed ?? ""} />
                    <span aria-current="true">{words.operations}</span>
                </div>
            </header>
            <div className="tera-desk__scroll">
                <div className="tera-desk__card tera-desk__card--over">
                    <div className="tera-desk__today">
                        <span className="tera-desk__grey">{words.today}</span>
                        <b>{data.today}</b>
                    </div>
                    <div className="tera-desk__boxes">
                        {boxes.map(([page, label, count]) => (
                            <button key={page} type="button" className="tera-desk__box" onClick={() => on.go(page)}>
                                <span>{label}</span>
                                <b>
                                    {count}
                                    <HotelGlyph name="next" size={18} />
                                </b>
                            </button>
                        ))}
                    </div>
                    <button type="button" className="tera-desk__counts" onClick={() => list("bookings")}>
                        {data.counts.split(" · ").map((half) => (
                            <span key={half}>{half}</span>
                        ))}
                        <HotelGlyph name="next" size={16} />
                    </button>
                </div>
                <div className="tera-desk__band" />
                <div className="tera-desk__segment">
                    <button type="button" aria-pressed={side === "checkIn"} onClick={() => on.go("home")}>
                        {words.checkIn}
                    </button>
                    <button type="button" aria-pressed={side === "checkOut"} onClick={() => on.go("home-out")}>
                        {words.checkOut}
                    </button>
                </div>
                <div className="tera-desk__card">
                    {stayingOf(data, side, open)}
                    <button type="button" className="tera-desk__outline" onClick={() => list("bookings")}>
                        {words.manage}
                    </button>
                    <button type="button" className="tera-desk__outline" onClick={() => list("rooms")}>
                        {words.allotment}
                    </button>
                </div>
            </div>
        </Fragment>
    )
}
