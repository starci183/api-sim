import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ExpediaBar } from "@/components/branches/ExpediaBar"
import { ExpediaStatus } from "@/components/leaves/ExpediaStatus"
import type { DeskRow, DeskSkinProps, ExpediaDeskData, ExpediaReservationView } from "@/modules/types"

/** One reservation and what the hotel does with it. */
interface ExpediaDeskReservationProps {
    readonly data: ExpediaDeskData
    readonly booking: ExpediaReservationView
    readonly row: DeskRow
    readonly isPending: boolean
    readonly on: DeskSkinProps["on"]
}

/** The stay, the money and the hotel's own facts of one booking. */
const factsOf = (data: ExpediaDeskData, booking: ExpediaReservationView): ReactElement => {
    const { words } = data
    const facts = [
        [words.reservationNo, booking.id],
        [words.bookedOn, booking.bookedOn],
        [words.confirmationCode, booking.confirmationCode],
        [words.request, booking.request],
    ] as const
    return (
        <section className="site-exp-desk__card">
            {facts.map(([label, value]) =>
                value === "" ? null : (
                    <div key={label} className="site-exp-desk__fact">
                        <span>{label}</span>
                        <span>{value}</span>
                    </div>
                ),
            )}
        </section>
    )
}

/** What was last said about the booking, and the way to the thread. */
const threadOf = (props: Pick<ExpediaDeskReservationProps, "data" | "booking" | "on">): ReactElement => {
    const { data, booking, on } = props
    const { words } = data
    const thread = data.threads.find((each) => each.id === booking.threadId)
    const open = (id: string): void => {
        on.openKind("messages")
        on.openRow(id)
    }
    return (
        <section className="site-exp-desk__card">
            <h3>{words.thread}</h3>
            {thread === undefined ? (
                <p className="site-exp-desk__quiet">{words.noThread}</p>
            ) : (
                <>
                    <p className="site-exp-desk__quiet">{thread.preview}</p>
                    <button type="button" className="site-exp-desk__link" onClick={() => open(thread.id)}>
                        {words.openThread}
                    </button>
                </>
            )}
        </section>
    )
}

/** One reservation of the Expedia partner app, with Confirm or Check in at its foot. */
export const ExpediaDeskReservation = (props: ExpediaDeskReservationProps): ReactElement => {
    const { data, booking, row, on } = props
    const { words } = data
    // what the guest and Expedia do stands beside the phone
    const jobs = row.jobs.filter((job) => job.aside === undefined)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <ExpediaBar title={booking.guest} sub={booking.total} backLabel={words.back} back={on.back} />
            <div className="site-exp-desk__scroll">
                <section className="site-exp-desk__card">
                    <ExpediaStatus text={booking.statusText} tone={booking.tone} />
                    <div className="site-exp-desk__stay">
                        <span>
                            <span>{words.checkIn}</span>
                            <b>{booking.checkIn}</b>
                        </span>
                        <span>
                            <span>{words.checkOut}</span>
                            <b>{booking.checkOut}</b>
                        </span>
                    </div>
                    <p className="site-exp-desk__quiet">{`${booking.nights}, ${booking.guests}`}</p>
                    {booking.checkedIn === "" ? null : <p className="site-exp-desk__good">{booking.checkedIn}</p>}
                </section>
                {factsOf(data, booking)}
                {threadOf(props)}
            </div>
            {jobs.length === 0 ? null : (
                <div className="site-exp-desk__foot">
                    {jobs.map((job, index) => (
                        <button
                            key={job.id}
                            type="button"
                            className="site-exp-desk__button"
                            data-fill={index === 0}
                            disabled={props.isPending}
                            onClick={() => on.press(row.id, job)}
                        >
                            {job.id === "confirm" ? words.confirm : words.markCheckedIn}
                        </button>
                    ))}
                </div>
            )}
        </Fragment>
    )
}
