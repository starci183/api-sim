import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import type { MetaChatApp } from "@/modules/types"
import { PHONE_CHAT_TYPING } from "./classNames"

/** Which app, what the dots mean, and the picture that stands for the Page. */
type PhoneChatTypingProps = {
    readonly app: MetaChatApp
    readonly label: string
    readonly initials: string
    readonly logo: string | null
}

/** The three dots of the Page writing. */
export const PhoneChatTyping = (props: PhoneChatTypingProps): ReactElement => {
    const classes = PHONE_CHAT_TYPING[props.app]
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={classes.group} data-side="page">
                <span className={classes.avatar}>
                    <PhoneFace initials={props.initials} picture={props.logo} size={28} />
                </span>
                <output className={classes.typing} aria-label={props.label}>
                    <span className={classes.dot} />
                    <span className={classes.dot} />
                    <span className={classes.dot} />
                </output>
            </div>
        </Fragment>
    )
}
