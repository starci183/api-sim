import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { HotelUnplayed } from "@/components/leaves/HotelUnplayed"
import type { DeskRow, DeskSkinProps, TripBookingView as Booking, TripDeskData } from "@/modules/types"

/** One booking and what the hotel can still do with it. */
interface TripDeskBookingProps {
    readonly data: TripDeskData
    readonly booking: Booking
    readonly row: DeskRow
    readonly isPending: boolean
    readonly on: DeskSkinProps["on"]
}

/** The last part of the detail: when the booking was made and the hotel's own number for it. */
const otherOf = (words: TripDeskData["words"], booking: Booking): ReactElement => (
    <>
        <div className="trip-desk__section">{words.other}</div>
        <div className="trip-desk__fact">
            {words.bookedOn}
            <span>{booking.bookedOn}</span>
        </div>
        {booking.confirmationNo === "" ? null : (
            <div className="trip-desk__fact">
                {words.confirmationNo}
                <span>{booking.confirmationNo}</span>
            </div>
        )}
    </>
)

/** The detail of a reservation in Trip eBooking. */
export const TripDeskBooking = (props: TripDeskBookingProps): ReactElement => {
    const { booking, row, on } = props
    const { words } = props.data
    const lines = [
        ["guests", booking.stayed],
        ["bed", booking.room],
        ["note", booking.remark === "" ? words.specialRequests : booking.remark],
    ] as const
    // what the guest does stands beside the phone, not in the hotel's app
    const jobs = row.jobs.filter((job) => job.aside === undefined)
    return (
        <Fragment reason="external: Trip eBooking">
            <div className="trip-desk__top trip-desk__top--left">
                <button type="button" aria-label={words.back} onClick={on.back}>
                    <HotelGlyph name="back" />
                </button>
                <HotelUnplayed icon={<HotelGlyph name="chat" />} notice={words.notPlayed ?? ""} />
            </div>
            <div className="trip-desk__scroll">
                <div className="trip-desk__head">
                    <span className="trip-desk__line">
                        <span className="trip-desk__pill">{booking.statusText}</span>
                        <span className="trip-desk__number">{`${words.bookingNo ?? ""} ${booking.id}`}</span>
                    </span>
                    <b>{booking.guest}</b>
                </div>
                <div className="trip-desk__stay">
                    <span>
                        <span className="trip-desk__small">{words.checkIn}</span>
                        <b>{booking.checkIn}</b>
                    </span>
                    <span className="trip-desk__days">{booking.nights}</span>
                    <span>
                        <span className="trip-desk__small">{words.checkOut}</span>
                        <b>{booking.checkOut}</b>
                    </span>
                </div>
                <div className="trip-desk__band" />
                {lines.map(([glyph, text]) => (
                    <div key={glyph} className="trip-desk__row">
                        <HotelGlyph name={glyph} />
                        {text}
                    </div>
                ))}
                <div className="trip-desk__band" />
                <div className="trip-desk__section">{words.paymentDetail}</div>
                <div className="trip-desk__row">
                    {words.total}
                    <b>{booking.total}</b>
                </div>
                <div className="trip-desk__band" />
                {otherOf(words, booking)}
            </div>
            {jobs.length === 0 ? null : (
                <div className="trip-desk__actions">
                    {jobs.map((job) => (
                        <button
                            key={job.id}
                            type="button"
                            className="trip-desk__button"
                            data-fill={!job.isDanger}
                            disabled={props.isPending}
                            onClick={() => on.press(row.id, job)}
                        >
                            {job.label}
                        </button>
                    ))}
                </div>
            )}
        </Fragment>
    )
}
