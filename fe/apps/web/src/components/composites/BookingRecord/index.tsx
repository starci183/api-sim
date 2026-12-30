import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import {
    BookingBack,
    bookingData,
    BookingDetail,
    BookingGuestSide,
    BookingReview,
    bookingSay,
    BookingScreen,
    BookingTalk,
} from "@/components/branches/BookingScreen"
import type { DeskSkinProps } from "@/modules/types"

type BookingRecordProps = DeskSkinProps

/** One booking, one conversation or one review. */
export const BookingRecord = (props: BookingRecordProps): ReactElement => {
    if (props.props.kind.id === "guest") return <BookingGuestSide {...props} />
    const say = bookingSay(props.props.desk)
    const data = bookingData(props.props.desk)
    const isReview = props.props.kind.id === "reviews"
    const review = isReview ? data?.reviews.find((each) => each.id === props.props.row?.id) : undefined
    const id = isReview ? review?.reservationId : props.props.row?.id
    const reservation = data?.reservations.find((each) => each.id === id)
    if (data === null || reservation === undefined)
        return (
            <Fragment reason="external: the simulated vendor's app">
                <BookingScreen
                    title={props.props.kind.label}
                    left={<BookingBack label={say("back")} onPress={props.on.back} />}
                    body={null}
                />
            </Fragment>
        )
    const part = { view: props, reservation, say }
    if (review !== undefined) return <BookingReview {...part} review={review} />
    if (props.props.kind.id === "messages") return <BookingTalk {...part} data={data} />
    return <BookingDetail {...part} />
}
