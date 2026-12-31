import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ExpediaDeskHome } from "@/components/composites/ExpediaDeskHome"
import { ExpediaDeskMessages } from "@/components/composites/ExpediaDeskMessages"
import { ExpediaDeskNav } from "@/components/composites/ExpediaDeskNav"
import { ExpediaDeskReservation } from "@/components/composites/ExpediaDeskReservation"
import { ExpediaDeskReservations } from "@/components/composites/ExpediaDeskReservations"
import { ExpediaDeskReview } from "@/components/composites/ExpediaDeskReview"
import { ExpediaDeskReviews } from "@/components/composites/ExpediaDeskReviews"
import { ExpediaDeskThread } from "@/components/composites/ExpediaDeskThread"
import type { DeskSkinProps, ExpediaDeskData } from "@/modules/types"

/** What a skin's screen is given. */
type ExpediaDeskPageProps = Readonly<DeskSkinProps>

/** A screen, and the place of the bottom bar it stands under; an open record has no bar. */
interface Stood {
    readonly at: "home" | "reservations" | "messages" | "reviews" | null
    readonly body: ReactElement
}

const reservationsOf = (props: DeskSkinProps, data: ExpediaDeskData): Stood => {
    const { row, isPending, kept } = props.props
    const booking = data.reservations.find((each) => each.id === row?.id)
    if (booking === undefined || row === null)
        return {
            at: "reservations",
            body: <ExpediaDeskReservations data={data} kept={kept.reservations} on={props.on} />,
        }
    return {
        at: null,
        body: <ExpediaDeskReservation data={data} booking={booking} row={row} isPending={isPending} on={props.on} />,
    }
}

const messagesOf = (props: DeskSkinProps, data: ExpediaDeskData): Stood => {
    const { row, isPending } = props.props
    const thread = data.threads.find((each) => each.id === row?.id)
    if (thread === undefined) return { at: "messages", body: <ExpediaDeskMessages data={data} on={props.on} /> }
    return {
        at: null,
        body: <ExpediaDeskThread data={data} thread={thread} isPending={isPending} on={props.on} />,
    }
}

const reviewsOf = (props: DeskSkinProps, data: ExpediaDeskData): Stood => {
    const { row, isPending } = props.props
    const review = data.reviews.find((each) => each.id === row?.id)
    if (review === undefined || row === null)
        return { at: "reviews", body: <ExpediaDeskReviews data={data} on={props.on} /> }
    return {
        at: null,
        body: <ExpediaDeskReview data={data} review={review} row={row} isPending={isPending} on={props.on} />,
    }
}

/** Which screen of the app is on show. */
const screenOf = (props: DeskSkinProps, data: ExpediaDeskData): Stood => {
    const { page, kind } = props.props
    if (page === "home") return { at: "home", body: <ExpediaDeskHome data={data} on={props.on} /> }
    if (kind.id === "messages") return messagesOf(props, data)
    if (kind.id === "reviews") return reviewsOf(props, data)
    return reservationsOf(props, data)
}

/** The Expedia partner app: the home, the reservations, the messages and the reviews. */
export const ExpediaDeskPage = (props: ExpediaDeskPageProps): ReactElement | null => {
    const { state } = props.props.desk
    if (state?.vendor !== "expedia") return null
    const { at, body } = screenOf(props, state.data)
    const { failed } = props.props
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className="site-exp-desk">
                {body}
                {failed === null ? null : (
                    <div role="alert" className="site-exp-desk__alert">
                        {failed.label}
                    </div>
                )}
                {at === null ? null : <ExpediaDeskNav data={state.data} at={at} on={props.on} />}
            </div>
        </Fragment>
    )
}
