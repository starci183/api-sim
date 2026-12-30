import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { HotelUnplayed } from "@/components/leaves/HotelUnplayed"
import type { DeskSkinProps, TripDeskData } from "@/modules/types"

/** The reservations of the open tab. */
interface TripDeskReservationsProps {
    readonly data: TripDeskData
    readonly view: DeskSkinProps["props"]
    readonly on: DeskSkinProps["on"]
}

/** The reservations of Trip eBooking with their tabs, under the day each was booked. */
export const TripDeskReservations = (props: TripDeskReservationsProps): ReactElement => {
    const { data, view, on } = props
    const { words } = data
    const tabs = [
        ["all", words.all],
        ["pending", words.unprocessed],
        ["confirmed", words.confirmed],
        ["rejected", words.rejected],
    ] as const
    const rows = view.kind.rows.flatMap((row) => data.bookings.filter((booking) => booking.id === row.id))
    const days = [...new Set(rows.map((booking) => booking.bookedOn))]
    return (
        <Fragment reason="external: Trip eBooking">
            <div className="site-trip-desk__top">
                <HotelUnplayed icon={<HotelGlyph name="search" />} notice={words.notPlayed ?? ""} />
                <HotelUnplayed icon={<HotelGlyph name="calendar" />} notice={words.notPlayed ?? ""} />
            </div>
            <h2 className="site-trip-desk__title">
                {words.reservations}
                <span className="site-trip-desk__dot" />
            </h2>
            <div className="site-trip-desk__segment">
                <button type="button" aria-pressed="true">
                    {words.bookingDate}
                </button>
                <HotelUnplayed label={words.checkInDate ?? ""} notice={words.notPlayed ?? ""} />
            </div>
            <div className="site-trip-desk__tabs">
                {tabs.map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={view.kind.id === id} onClick={() => on.openKind(id)}>
                        {label}
                        {id === "pending" && data.unprocessed > 0 ? <b>{data.unprocessed}</b> : null}
                    </button>
                ))}
                <div className="site-trip-desk__icon">
                    <HotelUnplayed icon={<HotelGlyph name="filter" />} notice={words.notPlayed ?? ""} />
                </div>
            </div>
            <div className="site-trip-desk__scroll">
                {rows.length === 0 ? (
                    <div className="site-trip-desk__empty">
                        <HotelGlyph name="bookings" size={96} />
                        {view.kind.empty}
                    </div>
                ) : null}
                {days.map((day) => (
                    <div key={day}>
                        <div className="site-trip-desk__date">{day}</div>
                        {rows
                            .filter((booking) => booking.bookedOn === day)
                            .map((booking) => (
                                <button
                                    key={booking.id}
                                    type="button"
                                    className="site-trip-desk__item"
                                    onClick={() => on.openRow(booking.id)}
                                >
                                    <span className="site-trip-desk__line">
                                        <span
                                            className="site-trip-desk__pill"
                                            data-open={booking.status === "Pending" || booking.status === "OnHold"}
                                        >
                                            {booking.statusText}
                                        </span>
                                        <span className="site-trip-desk__number">{booking.id}</span>
                                    </span>
                                    <span className="site-trip-desk__name">{booking.guest}</span>
                                    <span className="site-trip-desk__small">{booking.counts}</span>
                                    <span>{booking.room}</span>
                                </button>
                            ))}
                    </div>
                ))}
            </div>
        </Fragment>
    )
}
