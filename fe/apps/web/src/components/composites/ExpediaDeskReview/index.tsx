import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ExpediaBar } from "@/components/branches/ExpediaBar"
import { ExpediaStatus } from "@/components/leaves/ExpediaStatus"
import { TypedForm } from "@/components/leaves/TypedForm"
import type { DeskRow, DeskSkinProps, ExpediaDeskData, ExpediaReviewView } from "@/modules/types"

/** One review and the answer of the property. */
interface ExpediaDeskReviewProps {
    readonly data: ExpediaDeskData
    readonly review: ExpediaReviewView
    readonly row: DeskRow
    readonly isPending: boolean
    readonly on: DeskSkinProps["on"]
}

/** One review of the Expedia partner app; the hotel writes its response where Expedia lets it. */
export const ExpediaDeskReview = (props: ExpediaDeskReviewProps): ReactElement => {
    const { data, review, row, on } = props
    const { words } = data
    const mayRespond = row.jobs.some((job) => job.id === "respond")
    return (
        <Fragment reason="external: the simulated vendor's app">
            <ExpediaBar title={review.guest} sub={review.stay} backLabel={words.back} back={on.back} />
            <div className="site-exp-desk__scroll">
                <section className="site-exp-desk__card">
                    <div className="site-exp-desk__rating">
                        <span className="site-exp-desk__score">{review.rating}</span>
                        <span>{review.ratingText}</span>
                        <ExpediaStatus text={review.stageText} tone={review.tone} />
                    </div>
                    <h3>{review.title}</h3>
                    <p>{review.body}</p>
                </section>
                {review.notice === "" ? null : <p className="site-exp-desk__notice">{review.notice}</p>}
                {review.response === "" ? null : (
                    <section className="site-exp-desk__card">
                        <h3>{words.yourResponse}</h3>
                        <p>{review.response}</p>
                    </section>
                )}
                {mayRespond ? (
                    <TypedForm
                        place="expediaAnswer"
                        send={(text) => on.submit({ action: "respond", body: { reviewId: review.id, text } })}
                        fields={
                            <>
                                <h3>{words.writeResponse}</h3>
                                <textarea name="text" rows={4} maxLength={2000} aria-label={words.writeResponse} />
                                <button
                                    type="submit"
                                    className="site-exp-desk__button"
                                    data-fill="true"
                                    disabled={props.isPending}
                                >
                                    {words.postResponse}
                                </button>
                            </>
                        }
                    />
                ) : null}
            </div>
        </Fragment>
    )
}
