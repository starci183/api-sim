import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { MetaChatApp, PhoneFaceView } from "@/modules/types"
import { PHONE_CHAT_NAME } from "./classNames"

/** Which app, the name, whether it carries the mark of a verified account, and the picture that stands over it. */
type PhoneChatNameProps = {
    readonly app: MetaChatApp
    readonly name: string
    readonly isVerified: boolean
    readonly face?: PhoneFaceView
}

/** The name of a Page or an account in a chat of Meta, under its picture where one is given. */
export const PhoneChatName = (props: PhoneChatNameProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        {props.face === undefined ? null : (
            <PhoneFace initials={props.face.initials} picture={props.face.logo} size={props.face.size} />
        )}
        <div className={PHONE_CHAT_NAME[props.app].name}>
            {props.name}
            {props.isVerified ? (
                <span className={PHONE_CHAT_NAME[props.app].tick}>
                    <PhoneGlyph name="meta/verified" />
                </span>
            ) : null}
        </div>
    </Fragment>
)
