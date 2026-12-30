import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { TravelokaBar } from "@/components/leaves/TravelokaBar"
import type { DeskSkinProps, TravelokaDeskData } from "@/modules/types"

/** Every booking of the hotel. */
interface TravelokaDeskBookingsProps {
    readonly data: TravelokaDeskData
    readonly on: DeskSkinProps["on"]
}

/** The booking list of TERA, the newest on top. */
export const TravelokaDeskBookings = (props: TravelokaDeskBookingsProps): ReactElement => {
    const { data, on } = props
    const { words } = data
    return (
        <Fragment reason="external: TERA">
            <TravelokaBar
                title={words.bookings ?? ""}
                backLabel={words.back ?? ""}
                icon={<HotelGlyph name="back" />}
                back={() => on.go("home")}
            />
            <div className="site-tera-desk__scroll">
                <div className="site-tera-desk__card">
                    {data.bookings.length === 0 ? (
                        <div className="site-tera-desk__empty">
                            <HotelGlyph name="bookings" size={72} />
                            {words.noBookings}
                        </div>
                    ) : null}
                    {data.bookings.map((booking) => (
                        <button
                            key={booking.id}
                            type="button"
                            className="site-tera-desk__row"
                            onClick={() => on.openRow(booking.id)}
                        >
                            <span>
                                <b>{booking.guest}</b>
                                <span className="site-tera-desk__grey">{booking.reference}</span>
                                <span className="site-tera-desk__grey">{`${booking.checkIn} - ${booking.checkOut}`}</span>
                                <span className="site-tera-desk__grey">{booking.room}</span>
                            </span>
                            <span>
                                <span className="site-tera-desk__status" data-cancelled={booking.status === "Cancel"}>
                                    {booking.statusText}
                                </span>
                                <span className="site-tera-desk__status" data-good={booking.isAccepted}>
                                    {booking.isAccepted ? <HotelGlyph name="accepted" size={16} /> : null}
                                    {booking.acknowledgement}
                                </span>
                            </span>
                        </button>
                    ))}
                </div>
            </div>
        </Fragment>
    )
}
