import type { ReactElement } from "react"
import { EmptyNotice, type EmptyNoticeIllustration } from "@starci/grammar/common"

/** The words of a failure and its one way out. */
type ErrorNoticeProps = {
    readonly message: string
    readonly homeLabel: string
    readonly homeHref: string
    /** Draws the page again; given when the reader already stands where the button leads, so that it still does something. */
    readonly onRetry: (() => void) | undefined
    /** The art of the server's failure, given only where the whole app is gone with its frame; a page inside a frame wears an icon. */
    readonly art?: EmptyNoticeIllustration
}

/** A page that failed: its icon, or the art where the frame is gone too, one sentence and one way back. */
export const ErrorNotice = (props: ErrorNoticeProps): ReactElement => (
    <EmptyNotice
        scope="page"
        {...(props.art === undefined
            ? { isError: true }
            : { media: { systemPage: "server-error" as const, illustration: props.art } })}
        message={props.message}
        actionLabel={props.homeLabel}
        {...(props.onRetry === undefined ? { actionHref: props.homeHref } : { onAction: props.onRetry })}
    />
)
