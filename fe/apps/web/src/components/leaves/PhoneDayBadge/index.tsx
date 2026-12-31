import { Badge } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PHONE_DAY_BADGE } from "./classNames"

/** The day a run of messages begins; nothing while the day stays the same. */
type PhoneDayBadgeProps = {
    readonly day?: string | null | undefined
}

/** The line of a day in the middle of a chat, over the first message written that day. */
export const PhoneDayBadge = (props: PhoneDayBadgeProps): ReactElement | null =>
    props.day ? (
        <div className={PHONE_DAY_BADGE.line}>
            <Badge tone="neutral">{props.day}</Badge>
        </div>
    ) : null
