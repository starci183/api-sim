import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingGlyphs } from "@/components/leaves/BookingGlyphs"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import type { DeskWords } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

/** The month on show, the chosen day, and the days that have arrivals or departures. */
interface BookingCalendarProps {
    /** `YYYY-MM`. */
    readonly month: string
    /** `YYYY-MM-DD`. */
    readonly chosen: string
    readonly arrivals: ReadonlyArray<string>
    readonly departures: ReadonlyArray<string>
    readonly say: DeskWords
    readonly onDay: (day: string) => void
    readonly onMonth: (month: string) => void
}

const WEEK = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const

/** The month `by` months away from `month`. */
const turned = (month: string, by: number): string => {
    const [year = 0, number = 1] = month.split("-").map(Number)
    return new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7)
}

/** The empty places before the first day, and the days of the month. */
const daysOf = (month: string) => {
    const lead = new Date(`${month}-01T00:00:00Z`).getUTCDay()
    const last = new Date(`${turned(month, 1)}-01T00:00:00Z`).getTime() - 1
    const count = new Date(last).getUTCDate()
    return {
        blanks: WEEK.slice(0, lead),
        days: Array.from({ length: count }, (_, index) => ({
            number: index + 1,
            day: `${month}-${String(index + 1).padStart(2, "0")}`,
        })),
    }
}

/** The grey month of the Bookings screen: blue dots under days of arrival, grey under days of departure. */
export const BookingCalendar = (props: BookingCalendarProps): ReactElement => {
    const { blanks, days } = daysOf(props.month)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={BOOKING_UI.calendar}>
                <div className={BOOKING_UI.month}>
                    <button type="button" onClick={() => props.onMonth(turned(props.month, -1))}>
                        <GlyphSvg drawing={BookingGlyphs["booking/back"]} label={props.say("previous")} />
                    </button>
                    <b>{props.say(`months.${Number(props.month.slice(5))}`)}</b>
                    <button type="button" onClick={() => props.onMonth(turned(props.month, 1))}>
                        <GlyphSvg drawing={BookingGlyphs["booking/forward"]} label={props.say("next")} />
                    </button>
                </div>
                <div className={BOOKING_UI.days}>
                    {WEEK.map((each) => (
                        <small key={each}>{props.say(`week.${each}`)}</small>
                    ))}
                    {blanks.map((each) => (
                        <span key={each} />
                    ))}
                    {days.map(({ number, day }) => (
                        <button
                            key={day}
                            type="button"
                            data-day={day}
                            aria-pressed={day === props.chosen}
                            onClick={() => props.onDay(day)}
                        >
                            <span>{number}</span>
                            {props.arrivals.includes(day) ? <i data-dot="arrival" /> : null}
                            {props.departures.includes(day) ? <i data-dot="departure" /> : null}
                        </button>
                    ))}
                </div>
            </div>
        </Fragment>
    )
}
