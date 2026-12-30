import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import { BookingGlyphs, type BookingGlyphName } from "@/components/leaves/BookingGlyphs"
import { bookingData, bookingDayOf } from "@/modules/i18n"
import type { BookingStateData, BookingStateReservation, DeskSkinProps, DeskWords } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

/** One thing that happened at the property, the newest first. */
interface Notice {
    readonly id: string
    readonly at: string
    readonly day: string
    readonly chip: "bookings" | "cancellations" | "modifications" | "reviews"
    readonly kindId: "bookings" | "reviews"
    readonly reservation: BookingStateReservation
    readonly score?: number
}

const CHIP_OF = { new: "bookings", cancelled: "cancellations", modified: "modifications" } as const
const HEAD_OF = { bookings: "made", cancellations: "cancelled", modifications: "modified", reviews: "reviewed" }
const GLYPH_OF: Readonly<Record<Notice["chip"], BookingGlyphName>> = {
    bookings: "booking/calendar-check",
    cancellations: "booking/calendar-x",
    modifications: "booking/calendar",
    reviews: "booking/star",
}

const MINUTE = 60_000

const noticesOf = (data: BookingStateData): ReadonlyArray<Notice> =>
    [
        ...data.reservations.map((reservation): Notice => ({
            id: reservation.id,
            at: reservation.changedAt,
            day: reservation.changedDay,
            chip: CHIP_OF[reservation.status],
            kindId: "bookings",
            reservation,
        })),
        ...data.reviews.flatMap((review): ReadonlyArray<Notice> => {
            const reservation = data.reservations.find((each) => each.id === review.reservationId)
            return reservation === undefined
                ? []
                : [
                      {
                          id: review.id,
                          at: review.createdAt,
                          day: review.createdDay,
                          chip: "reviews",
                          kindId: "reviews",
                          reservation,
                          score: review.score,
                      },
                  ]
        }),
    ].toSorted((left, right) => right.at.localeCompare(left.at))

/** How long ago `at` was, in the app's words. */
const agoOf = (say: DeskWords, at: string, now: string): string => {
    const minutes = Math.max(0, Math.floor((Date.parse(now) - Date.parse(at)) / MINUTE))
    if (minutes < 1) return say("ago.now")
    if (minutes < 60) return say("ago.minutes", { count: minutes })
    const hours = Math.floor(minutes / 60)
    return hours < 24 ? say("ago.hours", { count: hours }) : say("ago.days", { count: Math.floor(hours / 24) })
}

/** The heading over the notices of a day: today, yesterday, or the day. */
const headingOf = (say: DeskWords, notice: Notice, now: string): string => {
    const day = bookingDayOf(notice.at)
    if (day === bookingDayOf(now)) return say("today")
    const yesterday = new Date(Date.parse(now) - 24 * 60 * MINUTE).toISOString()
    return day === bookingDayOf(yesterday) ? say("yesterday") : notice.day
}

type StayRowsProps = { readonly reservation: BookingStateReservation; readonly say: DeskWords }

/** The lower part of a reservation's card. */
const StayRows = ({ reservation, say }: StayRowsProps): ReactElement => {
    const rows = [
        { glyph: "booking/arrive", value: reservation.arrivalLong },
        { glyph: "booking/moon", value: say("nightCount", { count: reservation.nights }) },
        { glyph: "booking/bed", value: reservation.room },
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <span className={BOOKING_UI.facts}>
                {rows.map((row) => (
                    <span key={row.glyph} className={BOOKING_UI.fact}>
                        <GlyphSvg drawing={BookingGlyphs[row.glyph]} />
                        {row.value}
                    </span>
                ))}
            </span>
            <span className={BOOKING_UI.total}>
                {say("total")}: <b>{reservation.total}</b>
            </span>
        </Fragment>
    )
}

type CardProps = {
    readonly notice: Notice
    readonly say: DeskWords
    readonly age: string
    readonly isUnread: boolean
    readonly onOpen: () => void
}

const Card = ({ notice, say, age, isUnread, onOpen }: CardProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button type="button" className={BOOKING_UI.card} onClick={onOpen}>
            <span className={BOOKING_UI.cardHead}>
                <span className={BOOKING_UI.disc} data-chip={notice.chip}>
                    <GlyphSvg drawing={BookingGlyphs[GLYPH_OF[notice.chip]]} />
                </span>
                <span className={BOOKING_UI.grow}>
                    <b>{say(HEAD_OF[notice.chip], { name: notice.reservation.guestName })}</b>
                    {notice.score === undefined ? null : <b>{say("score", { score: notice.score })}</b>}
                    <small>{age}</small>
                </span>
                {isUnread ? <i className={BOOKING_UI.dot} /> : null}
            </span>
            {notice.score === undefined ? <StayRows reservation={notice.reservation} say={say} /> : null}
        </button>
    </Fragment>
)

/** The notices of the property: which were opened, and who is told when one is. */
interface BookingNoticesProps {
    readonly view: DeskSkinProps
    readonly say: DeskWords
    readonly opened: ReadonlyArray<string>
    readonly onOpened: (key: string) => void
}

/** The cards under the headings of their days. */
export const BookingNotices = (props: BookingNoticesProps): ReactElement => {
    const { view, say, opened, onOpened } = props
    const now = view.props.moment
    const data = bookingData(view.props.desk)
    const notices = data === null || now === undefined ? [] : noticesOf(data)
    const open = (notice: Notice, key: string): void => {
        onOpened(key)
        view.on.openKind(notice.kindId)
        view.on.openRow(notice.id)
    }
    if (notices.length === 0 || now === undefined)
        return (
            <Fragment reason="external: the simulated vendor's app">
                <p className={BOOKING_UI.empty}>{say("empty.home")}</p>
            </Fragment>
        )
    const headings = notices.map((notice) => headingOf(say, notice, now))
    return (
        <Fragment reason="external: the simulated vendor's app">
            {notices.map((notice, index) => {
                const key = `${notice.id}@${notice.at}`
                return (
                    <div key={notice.id} data-chip={notice.chip}>
                        {headings[index] === headings[index - 1] ? null : (
                            <b className={BOOKING_UI.day}>{headings[index]}</b>
                        )}
                        <Card
                            notice={notice}
                            say={say}
                            age={agoOf(say, notice.at, now)}
                            isUnread={!opened.includes(key)}
                            onOpen={() => open(notice, key)}
                        />
                    </div>
                )
            })}
        </Fragment>
    )
}
