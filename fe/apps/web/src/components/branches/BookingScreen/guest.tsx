import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingBack, BookingOff, BookingScreen } from "./chrome"
import { BOOKING_UI } from "./classNames"
import { BookingThread } from "./thread"
import { bookingData, bookingSay } from "./words"
import type { BookingStateData, BookingStateReservation, DeskSkinProps, DeskWords } from "@/modules/types"

type GuestProps = DeskSkinProps

type BookingGuestSideProps = DeskSkinProps

type ThreadsProps = {
    readonly view: GuestProps
    readonly data: BookingStateData | null
    readonly say: DeskWords
}

/** The threads of the played guest, one per stay. */
const Threads = ({ view, data, say }: ThreadsProps): ReactElement => {
    const mine = (data?.reservations ?? []).filter((each) => each.profileId === view.props.playedId).toReversed()
    const lastOf = (id: string) => data?.conversations.find((each) => each.reservationId === id)?.messages.at(-1)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={say("messages")}
                tabs={
                    <div className={BOOKING_UI.tabs}>
                        <span className={BOOKING_UI.tab} aria-current="page">
                            {say("propertyTab")}
                        </span>
                        <BookingOff label={say("service")} notice={say("notPlayed")} look="tab" />
                    </div>
                }
                body={
                    <>
                        {mine.length === 0 ? <p className={BOOKING_UI.empty}>{say("empty.messages")}</p> : null}
                        {mine.map((each) => (
                            <button
                                key={each.id}
                                type="button"
                                className={BOOKING_UI.row}
                                onClick={() => {
                                    view.on.openKind("guest")
                                    view.on.openRow(each.id)
                                }}
                            >
                                <span className={BOOKING_UI.grow}>
                                    <b>{view.props.desk.organization}</b>
                                    <span className={BOOKING_UI.muted}>
                                        {lastOf(each.id)?.text ?? say("messageProperty")}
                                    </span>
                                    <span className={BOOKING_UI.muted}>{each.stay}</span>
                                </span>
                            </button>
                        ))}
                    </>
                }
            />
        </Fragment>
    )
}

type ComposerProps = {
    readonly view: GuestProps
    readonly reservation: BookingStateReservation
    readonly say: DeskWords
}

/** Where the guest writes to the property. */
const Composer = ({ view, reservation, say }: ComposerProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <form
            className={BOOKING_UI.composer}
            onSubmit={(event) => {
                event.preventDefault()
                const form = event.currentTarget
                const value = new FormData(form).get("text")
                const text = typeof value === "string" ? value.trim() : ""
                if (text === "") return
                form.reset()
                void view.on.submit({ action: "messages", body: { reservationId: reservation.id, text } })
            }}
        >
            <input
                className={BOOKING_UI.input}
                name="text"
                aria-label={say("write")}
                placeholder={say("write")}
                autoComplete="off"
            />
            <button type="submit" className={BOOKING_UI.button} disabled={view.props.isPending}>
                {say("send")}
            </button>
        </form>
    </Fragment>
)

/** The guest's side: the threads with the property, and writing in one. */
export const BookingGuestSide = (props: BookingGuestSideProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    const data = bookingData(props.props.desk)
    const reservation = data?.reservations.find((each) => each.id === props.props.row?.id)
    if (reservation === undefined) return <Threads view={props} data={data} say={say} />
    const state = reservation.status === "cancelled" ? say("status.cancelled") : say("confirmed")
    const talk = data?.conversations.find((each) => each.reservationId === reservation.id)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={props.props.desk.organization}
                under={`${reservation.stay} · ${state}`}
                left={<BookingBack label={say("back")} onPress={props.on.back} />}
                body={<BookingThread messages={talk?.messages ?? []} side="guest" say={say} />}
                foot={<Composer view={props} reservation={reservation} say={say} />}
            />
        </Fragment>
    )
}
