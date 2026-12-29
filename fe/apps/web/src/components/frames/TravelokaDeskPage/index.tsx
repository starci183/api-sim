import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { TravelokaDeskBooking } from "@/components/composites/TravelokaDeskBooking"
import { TravelokaDeskBookings } from "@/components/composites/TravelokaDeskBookings"
import { TravelokaDeskHome } from "@/components/composites/TravelokaDeskHome"
import { TravelokaDeskRooms } from "@/components/composites/TravelokaDeskRooms"
import type { DeskSkinProps, TravelokaDeskData } from "@/modules/types"
import "./tera-desk.fragment.css"

/** What a skin's screen is given. */
type TravelokaDeskPageProps = Readonly<DeskSkinProps>

/** Which screen of TERA is on show. */
const screenOf = (props: DeskSkinProps, data: TravelokaDeskData): ReactElement => {
    const { page, kind, row } = props.props
    if (page !== null)
        return <TravelokaDeskHome data={data} side={page === "home-out" ? "checkOut" : "checkIn"} on={props.on} />
    if (kind.id === "rooms") return <TravelokaDeskRooms data={data} on={props.on} />
    const booking = data.bookings.find((each) => each.id === row?.id)
    if (booking === undefined) return <TravelokaDeskBookings data={data} on={props.on} />
    return <TravelokaDeskBooking data={data} booking={booking} back={props.on.back} />
}

/** TERA for Partners: the home, the bookings, one booking and the room allotment. */
export const TravelokaDeskPage = (props: TravelokaDeskPageProps): ReactElement | null => {
    const { state } = props.props.desk
    if (state?.vendor !== "traveloka") return null
    return (
        <Fragment reason="external: TERA">
            <div className="tera-desk">{screenOf(props, state.data)}</div>
        </Fragment>
    )
}
