import type { ReactElement, ReactNode } from "react"
import { COLUMN_CLASS_NAMES } from "./classNames"

/** What stands in the column. */
type VendorColumnProps = {
    readonly children: ReactNode
    /** A page that holds a field or two. */
    readonly isNarrow?: boolean
}

/** One column in the middle of the white pane, which keeps its full size. */
export const VendorColumn = (props: VendorColumnProps): ReactElement => (
    <div className={COLUMN_CLASS_NAMES[props.isNarrow === true ? "narrow" : "wide"]}>{props.children}</div>
)
