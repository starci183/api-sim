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

/** The detail of a booking in TERA. The staff answer nothing: the partner system does. */
export const TravelokaDeskBooking = (props: TravelokaDeskBookingProps): ReactElement => {
    const { booking } = props
    const { words } = props.data
    const facts = [
        [words.status, booking.statusText],
        [words.acknowledgement, booking.acknowledgement],
        [words.bookingId, booking.id],
        [words.checkIn, booking.checkIn],
        [words.checkOut, booking.checkOut],
        [words.room, booking.room],
        [words.plan, booking.plan],
        [words.total, booking.total],
        [words.request, booking.request],
        [words.bookedOn, booking.bookedOn],
        [words.partnerRef, booking.providerRef],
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
                    {facts.map(([term, value]) =>
                        value === "" ? null : (
                            <div key={term} className="site-tera-desk__fact">
                                <span className="site-tera-desk__grey">{term}</span>
                                <span>{value}</span>
                            </div>
                        ),
                    )}
                    <p className="site-tera-desk__grey">{words.note}</p>
                </div>
            </div>
        </Fragment>
    )
}
