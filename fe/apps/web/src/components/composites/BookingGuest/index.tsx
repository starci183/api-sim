import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingComposer } from "@/components/branches/BookingComposer"
import { BookingScreen } from "@/components/branches/BookingScreen"
import { BookingThread } from "@/components/branches/BookingThread"
import { BookingOff } from "@/components/leaves/BookingOff"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { BookingGlyphs } from "@/components/leaves/BookingGlyphs"
import { bookingData, bookingInitials, bookingSay } from "@/modules/i18n"
import type { BookingStateData, BookingStateReservation, DeskSkinProps, DeskWords } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

type BookingGuestProps = DeskSkinProps

type ThreadRowProps = {
    readonly view: BookingGuestProps
    readonly data: BookingStateData
    readonly stay: BookingStateReservation
    readonly say: DeskWords
}

/** One stay of the played guest, with the property's photo and the last thing said. */
const ThreadRow = ({ view, data, stay, say }: ThreadRowProps): ReactElement => {
    const last = data.conversations.find((each) => each.reservationId === stay.id)?.messages.at(-1)
    const isCancelled = stay.status === "cancelled"
    const open = (): void => {
        view.on.openKind("guest")
        view.on.openRow(stay.id)
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <button type="button" className={BOOKING_UI.row} onClick={open}>
                <PhoneFace initials={bookingInitials(view.props.desk.organization)} size={48} />
                <span className={BOOKING_UI.grow}>
                    <b>{view.props.desk.organization}</b>
                    <span className={BOOKING_UI.muted}>
                        {stay.stay}{" "}
                        <span data-tone={isCancelled ? "danger" : "success"}>
                            {say(isCancelled ? "status.cancelled" : "confirmed")}
                        </span>
                    </span>
                    <span className={BOOKING_UI.muted}>{last?.text ?? say("messageProperty")}</span>
                </span>
                {last?.from === "property" ? <i className={BOOKING_UI.dot} /> : null}
                <GlyphSvg drawing={BookingGlyphs["booking/forward"]} />
            </button>
        </Fragment>
    )
}

type ThreadsProps = {
    readonly view: BookingGuestProps
    readonly data: BookingStateData | null
    readonly say: DeskWords
}

/** The threads of the played guest, one per stay. */
const Threads = ({ view, data, say }: ThreadsProps): ReactElement => {
    const mine = (data?.reservations ?? []).filter((each) => each.profileId === view.props.playedId).toReversed()
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={say("messages")}
                look="guest"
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
                        <div className={BOOKING_UI.intro}>
                            <b>{say("messageProperty")}</b>
                            <span>{say("hostAnswers")}</span>
                        </div>
                        {mine.length === 0 ? <p className={BOOKING_UI.empty}>{say("empty.messages")}</p> : null}
                        {data === null
                            ? null
                            : mine.map((each) => (
                                  <ThreadRow key={each.id} view={view} data={data} stay={each} say={say} />
                              ))}
                    </>
                }
            />
        </Fragment>
    )
}

/** The page the guest's side opens on: the threads with the property, and writing in one. */
export const BookingGuest = (props: BookingGuestProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    const data = bookingData(props.props.desk)
    const reservation = data?.reservations.find((each) => each.id === props.props.row?.id)
    if (reservation === undefined) return <Threads view={props} data={data} say={say} />
    const state = reservation.status === "cancelled" ? say("status.cancelled") : say("confirmed")
    const talk = data?.conversations.find((each) => each.reservationId === reservation.id)
    const send = (text: string): void => {
        void props.on.submit({ action: "messages", body: { reservationId: reservation.id, text } })
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={props.props.desk.organization}
                under={`${reservation.stay} · ${state}`}
                look="guest"
                back={{ label: "", onPress: props.on.back }}
                body={
                    <div className={BOOKING_UI.talk}>
                        <p className={BOOKING_UI.stamp}>{say("today")}</p>
                        <BookingThread
                            messages={talk?.messages ?? []}
                            side="guest"
                            moment={props.props.moment}
                            other={props.props.desk.organization}
                            say={say}
                        />
                    </div>
                }
                foot={
                    <BookingComposer
                        placeholder={say("write")}
                        send={say("send")}
                        isPending={props.props.isPending}
                        onSend={send}
                    />
                }
            />
        </Fragment>
    )
}
