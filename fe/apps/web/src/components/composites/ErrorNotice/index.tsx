import type { ReactElement } from "react"
import { EmptyNotice } from "@starci/grammar/common"

/** The words of a failure and its one way out. */
type ErrorNoticeProps = {
    readonly message: string
    readonly homeLabel: string
    readonly homeHref: string
    /** Draws the page again; given when the reader already stands where the button leads, so that it still does something. */
    readonly onRetry: (() => void) | undefined
}

/** A page that failed while the frame round it stands: its icon, one sentence and one way back. */
export const ErrorNotice = (props: ErrorNoticeProps): ReactElement => (
    <EmptyNotice
        scope="page"
        isError
        message={props.message}
        actionLabel={props.homeLabel}
        {...(props.onRetry === undefined ? { actionHref: props.homeHref } : { onAction: props.onRetry })}
    />
)
