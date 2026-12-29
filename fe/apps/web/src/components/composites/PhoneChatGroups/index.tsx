import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhonePicture } from "@/components/leaves/PhonePicture"
import type { MetaChatApp, PhoneChatTalk } from "@/modules/types"
import { PHONE_CHAT_GROUP } from "./classNames"

/** Which app, and what the runs are drawn from. */
type PhoneChatGroupsProps = { readonly app: MetaChatApp; readonly talk: PhoneChatTalk }

/** How large a picture of a message is in each app. */
const PICTURE = { messenger: { width: 236, height: 168 }, instagram: { width: 220, height: 180 } } as const

/** When the talk of a chat of Meta began, and its runs of messages in the order they were said. */
export const PhoneChatGroups = (props: PhoneChatGroupsProps): ReactElement => {
    const classes = PHONE_CHAT_GROUP[props.app]
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={classes.when}>{props.talk.startedAt}</div>
            {props.talk.groups.map((group) => (
                <div key={group[0]?.id} className={classes.group} data-side={group[0]?.side}>
                    {group[0]?.side === "page" ? (
                        <span className={classes.avatar}>
                            <PhoneFace initials={props.talk.initials} picture={props.talk.logo} size={28} />
                        </span>
                    ) : null}
                    {group.map((message) => (
                        <Fragment key={message.id} reason="external: the simulated vendor's app">
                            {message.picture === null ? null : (
                                <PhonePicture
                                    src={message.picture}
                                    width={PICTURE[props.app].width}
                                    height={PICTURE[props.app].height}
                                    label={props.talk.words.photo}
                                    shape={props.app}
                                    isNew={message.isNew}
                                />
                            )}
                            {message.text === null ? null : (
                                <div className={classes.bubble} data-enter={message.isNew}>
                                    <span className={classes.words}>{message.text}</span>
                                </div>
                            )}
                        </Fragment>
                    ))}
                </div>
            ))}
        </Fragment>
    )
}
