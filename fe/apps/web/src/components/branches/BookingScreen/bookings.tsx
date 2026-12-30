import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingGlyphs } from "@/components/leaves/BookingGlyphs"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import type { BookingStateData, BookingStateReservation, DeskSkinProps, DeskWords } from "@/modules/types"
import { BookingCalendar } from "./calendar"
import { BOOKING_UI } from "./classNames"
import { bookingDayOf } from "./words"

/** What a stay does on the chosen day. */
type Move = "checkin" | "stayover" | "checkout"

/** The move of a stay on a day, or null when it has none there. */
const moveOn = (stay: BookingStateReservation, day: string): Move | null => {
    if (stay.status === "cancelled") return null
    if (stay.arrivalDay === day) return "checkin"
    if (stay.departureDay === day) return "checkout"
    return stay.arrivalDay < day && day < stay.departureDay ? "stayover" : null
}

type StayProps = {
    readonly view: DeskSkinProps
    readonly stay: BookingStateReservation
    readonly move: Move
    readonly say: DeskWords
}

/** The card of one stay on the chosen day, with the way to its conversation. */
const Stay = ({ view, stay, move, say }: StayProps): ReactElement => {
    const rows = [
        { glyph: "booking/calendar", value: stay.range },
        { glyph: "booking/moon", value: say("nightCount", { count: stay.nights }) },
        { glyph: "booking/person", value: say("guestCount", { count: stay.guests }) },
    ] as const
    const talk = (): void => {
        view.on.openKind("messages")
        view.on.openRow(stay.id)
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={BOOKING_UI.stay} data-enter={view.props.newRowIds.includes(stay.id)}>
                <button type="button" onClick={() => view.on.openRow(stay.id)}>
                    <span className={BOOKING_UI.tag}>
                        <GlyphSvg drawing={BookingGlyphs[move === "checkout" ? "booking/leave" : "booking/arrive"]} />
                        {say(`moves.${move}`)}
                    </span>
                    <b className={BOOKING_UI.stayName}>{stay.guestName}</b>
                    {rows.map((row) => (
                        <span key={row.glyph} className={BOOKING_UI.fact}>
                            <GlyphSvg drawing={BookingGlyphs[row.glyph]} />
                            {row.value}
                        </span>
                    ))}
                </button>
                <button type="button" className={BOOKING_UI.chat} onClick={talk}>
                    <GlyphSvg drawing={BookingGlyphs["booking/chats"]} label={say("message")} />
                </button>
            </div>
        </Fragment>
    )
}

/** The Bookings screen under its bar. */
interface BookingDayProps {
    readonly view: DeskSkinProps
    readonly data: BookingStateData
    readonly say: DeskWords
}

/** The calendar, the three figures of the chosen day, and its stays. */
export const BookingDay = (props: BookingDayProps): ReactElement => {
    const { view, data, say } = props
    const day = view.props.kept.day ?? bookingDayOf(view.props.moment)
    const pickDay = (picked: string): void => {
        view.on.keep("day", picked)
        view.on.keep("month", picked.slice(0, 7))
    }
    const active = data.reservations.filter((each) => each.status !== "cancelled")
    const moving = active.flatMap((stay) => {
        const move = moveOn(stay, day)
        return move === null ? [] : [{ stay, move }]
    })
    const next = active
        .map((each) => each.arrivalDay)
        .toSorted((left, right) => left.localeCompare(right))
        .find((arrival) => arrival > day)
    const counts = [
        { id: "checkins", move: "checkin" },
        { id: "stayovers", move: "stayover" },
        { id: "checkouts", move: "checkout" },
    ] as const
    if (day === "") return <Fragment reason="external: the simulated vendor's app">{null}</Fragment>
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingCalendar
                month={view.props.kept.month ?? day.slice(0, 7)}
                chosen={day}
                arrivals={active.map((each) => each.arrivalDay)}
                departures={active.map((each) => each.departureDay)}
                say={say}
                onDay={pickDay}
                onMonth={(month) => view.on.keep("month", month)}
            />
            <p className={BOOKING_UI.prop}>
                {view.props.desk.organization}
                <GlyphSvg drawing={BookingGlyphs["booking/up"]} />
            </p>
            <div className={BOOKING_UI.counts}>
                {counts.map((count) => (
                    <span key={count.id} className={BOOKING_UI.count}>
                        {say(count.id)}
                        <b>{moving.filter((each) => each.move === count.move).length}</b>
                    </span>
                ))}
            </div>
            {moving.map(({ stay, move }) => (
                <Stay key={stay.id} view={view} stay={stay} move={move} say={say} />
            ))}
            {moving.length === 0 ? (
                <div className={BOOKING_UI.empty}>
                    <p>{say("noArrivals")}</p>
                    {next === undefined ? null : (
                        <button type="button" className={BOOKING_UI.link} onClick={() => pickDay(next)}>
                            {say("viewUpcoming")}
                        </button>
                    )}
                </div>
            ) : null}
        </Fragment>
    )
}
