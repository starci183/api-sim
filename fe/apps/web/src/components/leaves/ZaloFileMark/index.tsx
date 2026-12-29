import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ZALO_FILE_MARK } from "./classNames"

/** The letters a file's name ends with: "PDF". */
type ZaloFileMarkProps = { readonly ending: string }

/** The square before the name of a sent file, which says what kind of file it is; the name beside it says the same. */
export const ZaloFileMark = (props: ZaloFileMarkProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false">
            <rect className={ZALO_FILE_MARK.ground} width="40" height="40" rx="8" />
            <text className={ZALO_FILE_MARK.letters} x="20" y="24" textAnchor="middle">
                {props.ending}
            </text>
        </svg>
    </Fragment>
)
