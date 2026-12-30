import type { ReactElement } from "react"
import { EmptyNotice } from "@starci/grammar/common"
import { DARK_PICTURE_CLASS_NAME, LIGHT_PICTURE_CLASS_NAME } from "./classNames"

/** The words of a failure and its one way out. */
type ErrorNoticeProps = {
    readonly message: string
    readonly homeLabel: string
    readonly homeHref: string
    /** Draws the page again; given when the reader already stands where the button leads, so that it still does something. */
    readonly onRetry: (() => void) | undefined
}

/** A page that failed (500): its picture, one sentence and one way back. */
export const ErrorNotice = (props: ErrorNoticeProps): ReactElement => (
    <>
        <div className={LIGHT_PICTURE_CLASS_NAME}>
            <EmptyNotice
                scope="page"
                media={{
                    systemPage: "server-error",
                    illustration: { staticsKey: "illustrations/broken.webp", assetSlot: "illustrations/broken" },
                }}
                message={props.message}
                actionLabel={props.homeLabel}
                {...(props.onRetry === undefined ? { actionHref: props.homeHref } : { onAction: props.onRetry })}
            />
        </div>
        <div className={DARK_PICTURE_CLASS_NAME}>
            <EmptyNotice
                scope="page"
                media={{
                    systemPage: "server-error",
                    illustration: {
                        staticsKey: "illustrations/broken-dark.webp",
                        assetSlot: "illustrations/broken-dark",
                    },
                }}
                message={props.message}
                actionLabel={props.homeLabel}
                {...(props.onRetry === undefined ? { actionHref: props.homeHref } : { onAction: props.onRetry })}
            />
        </div>
    </>
)
