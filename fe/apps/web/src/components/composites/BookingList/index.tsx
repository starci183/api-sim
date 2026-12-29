import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import {
    bookingData,
    BookingGuestSide,
    BookingBack,
    BookingFoot,
    BookingOff,
    bookingSay,
    BookingScreen,
    BOOKING_UI,
} from "@/components/branches/BookingScreen"
import type { BookingStateData, DeskRow, DeskSkinProps, DeskWords } from "@/modules/types"

type BookingListProps = DeskSkinProps

type CountsProps = { readonly data: BookingStateData | null; readonly say: DeskWords }

/** How many arrive, stay and leave. */
const Counts = ({ data, say }: CountsProps): ReactElement => {
    const active = data?.reservations.filter((each) => each.status !== "cancelled").length ?? 0
    const counts = [
        { id: "checkins", value: active },
        { id: "stayovers", value: 0 },
        { id: "checkouts", value: active },
    ]
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={BOOKING_UI.counts}>
                {counts.map((count) => (
                    <span key={count.id} className={BOOKING_UI.count}>
                        <b>{count.value}</b>
                        {say(count.id)}
                    </span>
                ))}
            </div>
        </Fragment>
    )
}

type LineProps = { readonly view: BookingListProps; readonly row: DeskRow }

/** One booking, conversation or review of the list. */
const Line = ({ view, row }: LineProps): ReactElement => {
    const { kind } = view.props
    const data = bookingData(view.props.desk)
    const talk = data?.conversations.find((each) => each.reservationId === row.id)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <button
                type="button"
                className={BOOKING_UI.row}
                data-enter={view.props.newRowIds.includes(row.id)}
                data-answered={kind.id === "messages" ? talk?.messages.at(-1)?.from !== "guest" : undefined}
                onClick={() => view.on.openRow(row.id)}
            >
                {kind.id === "reviews" ? <span className={BOOKING_UI.score}>{row.status}</span> : null}
                <span className={BOOKING_UI.grow}>
                    <b>{row.title}</b>
                    <span className={BOOKING_UI.muted}>{row.detail}</span>
                </span>
                {kind.id === "bookings" ? (
                    <span className={BOOKING_UI.muted} data-tone={row.tone}>
                        {row.status}
                    </span>
                ) : null}
            </button>
        </Fragment>
    )
}

type TabsProps = { readonly say: DeskWords }

/** The two kinds of conversation; only the guest's is played. */
const Guests = ({ say }: TabsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={BOOKING_UI.tabs}>
            <span className={BOOKING_UI.tab} aria-current="page">
                {say("guestTab")}
            </span>
            <BookingOff label={say("service")} notice={say("notPlayed")} look="tab" />
        </div>
    </Fragment>
)

/** The place at the foot that each list belongs to. */
const PLACE_OF: Readonly<Record<string, "bookings" | "messages" | "more">> = {
    bookings: "bookings",
    messages: "messages",
    reviews: "more",
}

/** The bookings, the conversations or the reviews of the property. */
export const BookingList = (props: BookingListProps): ReactElement => {
    if (props.props.kind.id === "guest") return <BookingGuestSide {...props} />
    const say = bookingSay(props.props.desk)
    const { kind } = props.props
    const back = <BookingBack label={say("back")} onPress={() => props.on.go("more")} />
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={kind.label}
                under={props.props.desk.organization}
                left={kind.id === "reviews" ? back : undefined}
                tabs={kind.id === "messages" ? <Guests say={say} /> : undefined}
                foot={<BookingFoot view={props.props} actions={props.on} current={PLACE_OF[kind.id] ?? "bookings"} />}
                body={
                    <>
                        {kind.id === "messages" ? (
                            <label className={BOOKING_UI.toggle}>
                                {say("unanswered")}
                                <input type="checkbox" data-filter="unanswered" />
                            </label>
                        ) : null}
                        {kind.id === "bookings" ? <Counts data={bookingData(props.props.desk)} say={say} /> : null}
                        {kind.rows.length === 0 ? <p className={BOOKING_UI.empty}>{kind.empty}</p> : null}
                        {kind.rows.map((row) => (
                            <Line key={row.id} view={props} row={row} />
                        ))}
                    </>
                }
            />
        </Fragment>
    )
}
