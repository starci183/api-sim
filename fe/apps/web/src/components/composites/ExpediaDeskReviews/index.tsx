import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ExpediaBar } from "@/components/leaves/ExpediaBar"
import { ExpediaStatus } from "@/components/leaves/ExpediaStatus"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import type { DeskSkinProps, ExpediaDeskData } from "@/modules/types"

/** The reviews of the property. */
interface ExpediaDeskReviewsProps {
    readonly data: ExpediaDeskData
    readonly on: DeskSkinProps["on"]
}

/** The review list of the Expedia partner app, the newest on top, each with its score. */
export const ExpediaDeskReviews = (props: ExpediaDeskReviewsProps): ReactElement => {
    const { data, on } = props
    const { words } = data
    return (
        <Fragment reason="external: the simulated vendor's app">
            <ExpediaBar title={words.reviews ?? ""} sub={data.property} />
            <div className="site-exp-desk__scroll">
                {data.reviews.length === 0 ? (
                    <div className="site-exp-desk__empty">
                        <HotelGlyph name="star" size={72} />
                        {words.noReviews}
                    </div>
                ) : null}
                {data.reviews.map((review) => (
                    <button
                        key={review.id}
                        type="button"
                        className="site-exp-desk__card site-exp-desk__review"
                        onClick={() => on.openRow(review.id)}
                    >
                        <span className="site-exp-desk__score">{review.rating}</span>
                        <span>
                            <b>{review.title}</b>
                            <span>{`${review.guest}, ${review.stay}`}</span>
                            <ExpediaStatus text={review.stageText} tone={review.tone} />
                        </span>
                    </button>
                ))}
            </div>
        </Fragment>
    )
}
