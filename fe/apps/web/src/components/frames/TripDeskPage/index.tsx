import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { TripDeskBar } from "@/components/composites/TripDeskBar"
import { TripDeskHome } from "@/components/composites/TripDeskHome"
import { TripDeskMessages } from "@/components/composites/TripDeskMessages"
import { TripDeskReservations } from "@/components/composites/TripDeskReservations"
import type { DeskSkinProps, TripDeskData } from "@/modules/types"
import "./trip-desk.fragment.css"

/** What a skin's screen is given. */
type TripDeskPageProps = Readonly<DeskSkinProps>

/** What stands over the bottom bar, and which place of the bar that is. */
const placeOf = (props: DeskSkinProps, data: TripDeskData): [TripDeskPlace, ReactElement] => {
    const { page, kind } = props.props
    if (page === "home") return ["home", <TripDeskHome key="home" data={data} />]
    if (kind.id === "messages")
        return ["messages", <TripDeskMessages key="messages" data={data} empty={kind.empty} on={props.on} />]
    return ["reservations", <TripDeskReservations key="list" data={data} view={props.props} on={props.on} />]
}

/** The place of the bottom bar that is open. */
type TripDeskPlace = "home" | "reservations" | "messages"

/** The home, the reservations and the messages of Trip eBooking, over its bottom bar. */
export const TripDeskPage = (props: TripDeskPageProps): ReactElement | null => {
    const { state } = props.props.desk
    if (state?.vendor !== "trip") return null
    const [at, body] = placeOf(props, state.data)
    return (
        <Fragment reason="external: Trip eBooking">
            <div className="trip-desk">
                {body}
                <TripDeskBar data={state.data} at={at} on={props.on} />
            </div>
        </Fragment>
    )
}
