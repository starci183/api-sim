import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { TripDeskBooking } from "@/components/composites/TripDeskBooking"
import { TripDeskChat } from "@/components/composites/TripDeskChat"
import { TripDeskRefuse } from "@/components/composites/TripDeskRefuse"
import { TripDeskSheet } from "@/components/composites/TripDeskSheet"
import type { DeskSkinProps } from "@/modules/types"

/** What a skin's screen is given. */
type TripDeskRecordProps = Readonly<DeskSkinProps>

/** From a chat to the booking it is about. */
const openBooking = (props: DeskSkinProps, reservationId: string): void => {
    props.on.openKind("all")
    props.on.openRow(reservationId)
}

/** One booking or one chat of Trip eBooking, with the sheet or the question a job opens over it. */
export const TripDeskRecord = (props: TripDeskRecordProps): ReactElement | null => {
    const { desk, row, job, isPending } = props.props
    if (desk.state?.vendor !== "trip" || row === null) return null
    const { data } = desk.state
    const booking = data.bookings.find((each) => each.id === row.id)
    const chat = data.chats.find((each) => each.id === row.id)
    const asked = job?.ask ? <TripDeskSheet data={data} view={props.props} on={props.on} /> : null
    const questioned = job?.ask === null ? <TripDeskRefuse data={data} on={props.on} /> : null
    return (
        <Fragment reason="external: Trip eBooking">
            <div className="site-trip-desk">
                {chat === undefined ? null : (
                    <TripDeskChat
                        data={data}
                        chat={chat}
                        back={props.on.back}
                        open={() => openBooking(props, chat.reservationId)}
                    />
                )}
                {booking === undefined ? null : (
                    <TripDeskBooking data={data} booking={booking} row={row} isPending={isPending} on={props.on} />
                )}
                {asked}
                {questioned}
            </div>
        </Fragment>
    )
}
