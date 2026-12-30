import type { ReactElement } from "react"
import { EmptyNotice } from "@starci/grammar/common"
import { DARK_PICTURE_CLASS_NAME, LIGHT_PICTURE_CLASS_NAME } from "./classNames"

/** The words of a missing page and the way back. */
type NotFoundNoticeProps = {
    readonly message: string
    readonly homeLabel: string
    readonly homeHref: string
}

/** A missing page (404): its picture, one sentence and one way back. */
export const NotFoundNotice = (props: NotFoundNoticeProps): ReactElement => (
    <>
        <div className={LIGHT_PICTURE_CLASS_NAME}>
            <EmptyNotice
                scope="page"
                media={{
                    systemPage: "not-found",
                    illustration: { staticsKey: "illustrations/not-found.webp", assetSlot: "illustrations/not-found" },
                }}
                message={props.message}
                actionLabel={props.homeLabel}
                actionHref={props.homeHref}
            />
        </div>
        <div className={DARK_PICTURE_CLASS_NAME}>
            <EmptyNotice
                scope="page"
                media={{
                    systemPage: "not-found",
                    illustration: {
                        staticsKey: "illustrations/not-found-dark.webp",
                        assetSlot: "illustrations/not-found-dark",
                    },
                }}
                message={props.message}
                actionLabel={props.homeLabel}
                actionHref={props.homeHref}
            />
        </div>
    </>
)
