import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { MetaChatApp, PhoneReply } from "@/modules/types"
import { PHONE_CHAT_REPLIES } from "./classNames"

/** The buttons the Page offers, what they are called together, and what a press sends. */
type PhoneChatRepliesProps = {
    readonly app: MetaChatApp
    readonly label: string
    readonly replies: ReadonlyArray<PhoneReply>
    readonly onTap: (title: string, payload: string) => void
}

/** The quick replies of the Page; nothing while it offers none. */
export const PhoneChatReplies = (props: PhoneChatRepliesProps): ReactElement | null =>
    props.replies.length === 0 ? null : (
        <Fragment reason="external: the simulated vendor's app">
            <div className={PHONE_CHAT_REPLIES[props.app].replies} role="group" aria-label={props.label}>
                {props.replies.map((reply) => (
                    <button
                        key={reply.payload}
                        type="button"
                        className={PHONE_CHAT_REPLIES[props.app].reply}
                        onClick={() => props.onTap(reply.title, reply.payload)}
                    >
                        {reply.title}
                    </button>
                ))}
            </div>
        </Fragment>
    )
