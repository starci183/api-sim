import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BOOKING_UI } from "./classNames"
import type { BookingStateMessage, DeskWords } from "@/modules/types"

/** The messages of one conversation, seen from one side of it. */
interface BookingThreadProps {
    readonly messages: ReadonlyArray<BookingStateMessage>
    /** Whose side is mine: their messages stand on the right. */
    readonly side: "guest" | "property"
    readonly say: DeskWords
}

/** The bubbles of a conversation. */
export const BookingThread = (props: BookingThreadProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <ol className={BOOKING_UI.bubbles}>
            {props.messages.map((message) => (
                <li
                    key={message.id}
                    className={BOOKING_UI.bubble}
                    data-mine={message.from === props.side}
                    data-enter="true"
                >
                    <span>{message.isRedacted ? props.say("removed") : message.text}</span>
                    <small>
                        {message.time}
                        {message.from === props.side ? ` · ${props.say("delivered")}` : ""}
                    </small>
                </li>
            ))}
        </ol>
    </Fragment>
)
