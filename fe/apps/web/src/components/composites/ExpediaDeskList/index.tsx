import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ExpediaBar } from "@/components/branches/ExpediaBar"
import { ExpediaStatus } from "@/components/leaves/ExpediaStatus"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import type { DeskSkinProps, ExpediaDeskData } from "@/modules/types"

/** Which list of the property is open. */
interface ExpediaDeskListProps {
    readonly list: "messages" | "reviews"
    readonly data: ExpediaDeskData
    readonly on: DeskSkinProps["on"]
}

/** A list screen of the Expedia partner app: the threads, where one the guest wrote last in carries a mark, or the reviews with the newest on top. */
export const ExpediaDeskList = (props: ExpediaDeskListProps): ReactElement => {
    const { data, on } = props
    const { words } = data
    const isMessages = props.list === "messages"
    const count = isMessages ? data.threads.length : data.reviews.length
    return (
        <Fragment reason="external: the simulated vendor's app">
            <ExpediaBar title={words[props.list] ?? ""} sub={data.property} />
            <div className="site-exp-desk__scroll">
                {count === 0 ? (
                    <div className="site-exp-desk__empty">
                        <HotelGlyph name={isMessages ? "chat" : "star"} size={72} />
                        {isMessages ? words.noThreads : words.noReviews}
                    </div>
                ) : null}
                {isMessages
                    ? data.threads.map((thread) => (
                          <button
                              key={thread.id}
                              type="button"
                              className="site-exp-desk__card site-exp-desk__preview"
                              data-waiting={thread.isWaiting}
                              onClick={() => on.openRow(thread.id)}
                          >
                              <span>
                                  <b>{thread.guest}</b>
                                  <span className="site-exp-desk__time">{thread.time}</span>
                              </span>
                              <span className="site-exp-desk__clip">{thread.preview}</span>
                              <span className="site-exp-desk__time">{thread.stay}</span>
                          </button>
                      ))
                    : data.reviews.map((review) => (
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
