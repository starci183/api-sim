import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ZALO_FILE_MARK } from "./classNames"

/** The letters a file's name ends with: "PDF". */
type ZaloFileMarkProps = { readonly ending: string }

/** The sheet before the name of a sent file, which says what kind of file it is; the name beside it says the same. */
export const ZaloFileMark = (props: ZaloFileMarkProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg viewBox="0 0 35 43" width="35" height="43" aria-hidden="true" focusable="false">
            <path
                className={ZALO_FILE_MARK.ground}
                d="M5 0h20l10 10v28a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5z"
            />
            <path className={ZALO_FILE_MARK.fold} d="M25 0l10 10h-7a3 3 0 0 1-3-3z" />
            <text className={ZALO_FILE_MARK.letters} x="17.5" y="29" textAnchor="middle">
                {props.ending}
            </text>
        </svg>
    </Fragment>
)
