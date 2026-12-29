import type { ReactElement } from "react"
import { EmptyNotice } from "@starci/grammar/common"

/** The words of a missing page and the way home. */
type NotFoundNoticeProps = {
    readonly title: string
    readonly description: string
    readonly homeLabel: string
    /** The app's front door. */
    readonly homeHref: string
}

/** A missing page (404): the one page-level empty state, the words and one way back to the front door. */
export const NotFoundNotice = (props: NotFoundNoticeProps): ReactElement => (
    <EmptyNotice
        scope="page"
        message={props.title}
        description={props.description}
        actionLabel={props.homeLabel}
        actionHref={props.homeHref}
    />
)
