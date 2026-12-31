import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ExpediaBar } from "@/components/branches/ExpediaBar"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import type { DeskSkinProps, ExpediaDeskData, ExpediaReservationView } from "@/modules/types"

/** The day of the property. */
interface ExpediaDeskHomeProps {
    readonly data: ExpediaDeskData
    readonly on: DeskSkinProps["on"]
}

/** Opens one record of one kind. */
type Open = (kind: string, id: string) => void

/** The bookings the hotel has not confirmed yet, what the home asks to be done first. */
const toConfirm = (data: ExpediaDeskData): ReadonlyArray<ExpediaReservationView> =>
    data.reservations.filter((each) => each.confirmationCode === "" && each.tab === "upcoming")

const confirmCard = (data: ExpediaDeskData, open: Open): ReactElement => {
    const rows = toConfirm(data)
    return (
        <section className="site-exp-desk__card">
            <h3>
                {data.words.toConfirm}
                {rows.length === 0 ? null : <span className="site-exp-desk__count">{rows.length}</span>}
            </h3>
            {rows.length === 0 ? <p className="site-exp-desk__quiet">{data.words.noneToConfirm}</p> : null}
            {rows.map((row) => (
                <button
                    key={row.id}
                    type="button"
                    className="site-exp-desk__row"
                    onClick={() => open("reservations", row.id)}
                >
                    <span>
                        <b>{row.guest}</b>
                        <span>{`${row.checkIn} - ${row.checkOut}, ${row.nights}`}</span>
                    </span>
                    <HotelGlyph name="next" size={18} />
                </button>
            ))}
        </section>
    )
}

const waitingCard = (data: ExpediaDeskData, open: Open): ReactElement => {
    const rows = data.threads.filter((thread) => thread.isWaiting)
    return (
        <section className="site-exp-desk__card">
            <h3>{data.words.waiting}</h3>
            {rows.length === 0 ? <p className="site-exp-desk__quiet">{data.words.noneWaiting}</p> : null}
            {rows.map((thread) => (
                <button
                    key={thread.id}
                    type="button"
                    className="site-exp-desk__row"
                    onClick={() => open("messages", thread.id)}
                >
                    <span>
                        <b>{thread.guest}</b>
                        <span className="site-exp-desk__clip">{thread.preview}</span>
                    </span>
                    <span className="site-exp-desk__time">{thread.time}</span>
                </button>
            ))}
        </section>
    )
}

const reviewCard = (data: ExpediaDeskData, open: Open): ReactElement => {
    const review = data.reviews[0]
    return (
        <section className="site-exp-desk__card">
            <h3>{data.words.latestReview}</h3>
            {review === undefined ? (
                <p className="site-exp-desk__quiet">{data.words.noLatestReview}</p>
            ) : (
                <button type="button" className="site-exp-desk__row" onClick={() => open("reviews", review.id)}>
                    <span className="site-exp-desk__score">{review.rating}</span>
                    <span>
                        <b>{review.title}</b>
                        <span>{`${review.guest}, ${review.stageText}`}</span>
                    </span>
                    <HotelGlyph name="next" size={18} />
                </button>
            )}
        </section>
    )
}

/** The home of the Expedia partner app: who comes and goes today, then what waits for the hotel. */
export const ExpediaDeskHome = (props: ExpediaDeskHomeProps): ReactElement => {
    const { data, on } = props
    const { words } = data
    const open: Open = (kind, id) => {
        on.openKind(kind)
        on.openRow(id)
    }
    const today = [
        [words.arrivals, data.arriving.length],
        [words.departures, data.departing.length],
        [words.inHouse, data.inHouse.length],
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <ExpediaBar title={data.property} sub={data.propertyId} />
            <div className="site-exp-desk__scroll">
                <div className="site-exp-desk__today">
                    <span>{`${words.today ?? ""}, ${data.today}`}</span>
                    <div>
                        {today.map(([label, count]) => (
                            <span key={label}>
                                <b>{count}</b>
                                {label}
                            </span>
                        ))}
                    </div>
                </div>
                {confirmCard(data, open)}
                {waitingCard(data, open)}
                {reviewCard(data, open)}
            </div>
        </Fragment>
    )
}
