import type { ReactElement } from "react"
import { BookingDayList } from "@/components/composites/BookingDayList"
import { BookingGuest } from "@/components/composites/BookingGuest"
import { BookingMessageList } from "@/components/composites/BookingMessageList"
import { BookingReviewList } from "@/components/composites/BookingReviewList"
import type { DeskSkinProps } from "@/modules/types"

type BookingListProps = DeskSkinProps

/** The bookings, the conversations or the reviews of the property, and the guest's own list. */
export const BookingList = (props: BookingListProps): ReactElement => {
    const { id } = props.props.kind
    if (id === "guest") return <BookingGuest {...props} />
    if (id === "reviews") return <BookingReviewList {...props} />
    if (id === "messages") return <BookingMessageList {...props} />
    return <BookingDayList {...props} />
}
