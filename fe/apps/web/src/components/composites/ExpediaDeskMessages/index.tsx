import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ExpediaBar } from "@/components/leaves/ExpediaBar"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import type { DeskSkinProps, ExpediaDeskData } from "@/modules/types"

/** The threads of the property. */
interface ExpediaDeskMessagesProps {
    readonly data: ExpediaDeskData
    readonly on: DeskSkinProps["on"]
}

/** The message list of the Expedia partner app; a thread the guest wrote last in carries a mark. */
export const ExpediaDeskMessages = (props: ExpediaDeskMessagesProps): ReactElement => {
    const { data, on } = props
    const { words } = data
    return (
        <Fragment reason="external: the simulated vendor's app">
            <ExpediaBar title={words.messages ?? ""} sub={data.property} />
            <div className="site-exp-desk__scroll">
                {data.threads.length === 0 ? (
                    <div className="site-exp-desk__empty">
                        <HotelGlyph name="chat" size={72} />
                        {words.noThreads}
                    </div>
                ) : null}
                {data.threads.map((thread) => (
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
                ))}
            </div>
        </Fragment>
    )
}
