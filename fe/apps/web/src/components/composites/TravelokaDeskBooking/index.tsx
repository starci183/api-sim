import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { TravelokaBar } from "@/components/leaves/TravelokaBar"
import type { TravelokaBookingView as Booking, TravelokaDeskData } from "@/modules/types"

/** One booking and the way back. */
interface TravelokaDeskBookingProps {
    readonly data: TravelokaDeskData
    readonly booking: Booking
    readonly back: () => void
}

/** The facts of one group, the empty ones left out. */
const factsOf = (facts: ReadonlyArray<readonly [string | undefined, string]>): ReadonlyArray<ReactElement | null> =>
    facts.map(([term, value]) =>
        value === "" ? null : (
            <div key={term} className="site-tera-desk__fact">
                <span className="site-tera-desk__grey">{term}</span>
                <span>{value}</span>
            </div>
        ),
    )

/** The detail of a booking in TERA: the stay first, then the room and its price, then its numbers. The staff answer nothing: the partner system does. */
export const TravelokaDeskBooking = (props: TravelokaDeskBookingProps): ReactElement => {
    const { booking } = props
    const { words } = props.data
    const stay = [
        [words.checkIn, booking.checkIn],
        [words.checkOut, booking.checkOut],
    ] as const
    return (
        <Fragment reason="external: TERA">
            <TravelokaBar
                title={booking.guest ?? ""}
                backLabel={words.back ?? ""}
                icon={<HotelGlyph name="back" />}
                back={props.back}
            />
            <div className="site-tera-desk__scroll">
                <div className="site-tera-desk__card">
                    <span className="site-tera-desk__status" data-cancelled={booking.status === "Cancel"}>
                        <b>{booking.statusText}</b>
                    </span>
                    <div className="site-tera-desk__boxes">
                        {stay.map(([term, day]) => (
                            <div key={term} className="site-tera-desk__box">
                                <span className="site-tera-desk__grey">{term}</span>
                                <b>{day}</b>
                            </div>
                        ))}
                    </div>
                    {factsOf([[words.acknowledgement, booking.acknowledgement]])}
                </div>
                <div className="site-tera-desk__card">
                    {factsOf([
                        [words.room, booking.room],
                        [words.plan, booking.plan],
                        [words.request, booking.request],
                        [words.total, booking.total],
                    ])}
                </div>
                <div className="site-tera-desk__card">
                    {factsOf([
                        [words.bookingId, booking.id],
                        [words.bookedOn, booking.bookedOn],
                        [words.partnerRef, booking.providerRef],
                    ])}
                    <p className="site-tera-desk__grey">{words.note}</p>
                </div>
            </div>
        </Fragment>
    )
}
