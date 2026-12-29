import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { MetaChatApp } from "@/modules/types"
import { PHONE_CHAT_THREAD } from "./classNames"

/** Which app, what the talk is called, and what stands in it. */
type PhoneChatThreadProps = {
    readonly app: MetaChatApp
    readonly label: string
    readonly opensAtTop?: boolean
    readonly children: ReactNode
}

/** The talk of a chat of Meta, which keeps its foot in view and scrolls inside the phone. */
export const PhoneChatThread = (props: PhoneChatThreadProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div
            className={PHONE_CHAT_THREAD[props.app].thread}
            data-opens={props.opensAtTop === true ? "top" : undefined}
            role="log"
            aria-label={props.label}
            tabIndex={0}
        >
            <div className={PHONE_CHAT_THREAD[props.app].talk}>{props.children}</div>
        </div>
    </Fragment>
)
