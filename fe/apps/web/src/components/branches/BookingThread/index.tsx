import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { bookingInitials } from "@/modules/i18n"
import type { BookingStateMessage, DeskWords } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

/** The messages of one conversation, seen from one side of it. */
interface BookingThreadProps {
    readonly messages: ReadonlyArray<BookingStateMessage>
    /** Whose side is mine: their messages stand on the right. */
    readonly side: "guest" | "property"
    /** Whose face stands by the messages of the other side. */
    readonly other: string
    readonly say: DeskWords
    /** The simulated moment: a message just written is painted as new. */
    readonly moment: string | undefined
}

/** How long after its writing a message counts as new. */
const NEW_FOR_MS = 3000

/** The bubbles of a conversation. */
export const BookingThread = (props: BookingThreadProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <ol className={BOOKING_UI.bubbles} data-side={props.side}>
            {props.messages.map((message) => {
                const isMine = message.from === props.side
                const isNew = Date.parse(props.moment ?? message.at) - Date.parse(message.at) < NEW_FOR_MS
                return (
                    <li
                        key={message.id}
                        className={BOOKING_UI.turn}
                        data-mine={isMine}
                        data-enter={isNew && props.moment !== undefined}
                    >
                        {isMine ? null : <PhoneFace initials={bookingInitials(props.other)} size={32} />}
                        <span className={BOOKING_UI.said}>
                            <span className={BOOKING_UI.bubble}>
                                {message.isRedacted ? props.say("removed") : message.text}
                            </span>
                            <small>{isMine && props.side === "property" ? props.say("delivered") : message.time}</small>
                        </span>
                    </li>
                )
            })}
        </ol>
    </Fragment>
)
