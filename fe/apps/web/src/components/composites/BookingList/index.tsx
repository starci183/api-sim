import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import {
    BookingBack,
    BookingConversations,
    bookingData,
    BookingDay,
    BookingFoot,
    BookingGuestSide,
    BookingOff,
    BookingReviews,
    bookingSay,
    BookingScreen,
    BOOKING_UI,
} from "@/components/branches/BookingScreen"
import type { DeskSkinProps, DeskWords } from "@/modules/types"

type BookingListProps = DeskSkinProps

type GuestsProps = { readonly say: DeskWords }

/** The two kinds of conversation; only the guest's is played. */
const Guests = ({ say }: GuestsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={BOOKING_UI.tabs}>
            <span className={BOOKING_UI.tab} aria-current="page">
                {say("guestTab")}
            </span>
            <BookingOff label={say("service")} notice={say("notPlayed")} look="tab" />
        </div>
    </Fragment>
)

/** The bookings, the conversations or the reviews of the property. */
export const BookingList = (props: BookingListProps): ReactElement => {
    if (props.props.kind.id === "guest") return <BookingGuestSide {...props} />
    const say = bookingSay(props.props.desk)
    const { kind } = props.props
    const data = bookingData(props.props.desk)
    const search = <BookingOff label={say("search")} notice={say("notPlayed")} look="icon" glyph="booking/search" />
    if (kind.id === "reviews")
        return (
            <Fragment reason="external: the simulated vendor's app">
                <BookingScreen
                    title={kind.label}
                    under={props.props.desk.organization}
                    left={<BookingBack label={say("more")} onPress={() => props.on.go("more")} />}
                    foot={<BookingFoot view={props.props} actions={props.on} current="more" />}
                    body={<BookingReviews view={props} say={say} />}
                />
            </Fragment>
        )
    const isMessages = kind.id === "messages"
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={kind.label}
                {...(isMessages ? {} : { look: "title" as const })}
                right={
                    isMessages ? (
                        search
                    ) : (
                        <>
                            <BookingOff
                                label={say("listView")}
                                notice={say("notPlayed")}
                                look="icon"
                                glyph="booking/list"
                            />
                            {search}
                        </>
                    )
                }
                tabs={isMessages ? <Guests say={say} /> : undefined}
                foot={
                    <BookingFoot view={props.props} actions={props.on} current={isMessages ? "messages" : "bookings"} />
                }
                body={
                    <>
                        {isMessages ? <BookingConversations view={props} say={say} /> : null}
                        {!isMessages && data !== null ? <BookingDay view={props} data={data} say={say} /> : null}
                    </>
                }
            />
        </Fragment>
    )
}
