import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { VendorId } from "@/modules/config"
import { DESK_FRAME } from "./classNames"

/** What the head of a desk says, and the records under it. */
interface DeskFrameProps {
    readonly vendor: VendorId
    readonly title: string
    readonly organization: string
    readonly children: ReactNode
}

/**
 * The place the desk of a vendor without a phone stands in: a head in the vendor's colour with its logo, then the records,
 * which scroll inside, so the desk is as tall with one record as with two hundred.
 */
export const DeskFrame = (props: DeskFrameProps): ReactElement => (
    <Fragment reason="external: the desk of a simulated vendor">
        <div className={DESK_FRAME.root} data-vendor={props.vendor}>
            <header className={DESK_FRAME.head}>
                <span className={DESK_FRAME.mark}>
                    <VendorLogo vendor={props.vendor} size={24} />
                </span>
                <span className={DESK_FRAME.names}>
                    <span className={DESK_FRAME.title}>{props.title}</span>
                    <span className={DESK_FRAME.organization}>{props.organization}</span>
                </span>
            </header>
            <div className={DESK_FRAME.body}>{props.children}</div>
        </div>
    </Fragment>
)

/** The two lines of a row, and whether it just arrived. */
interface DeskRowNameProps {
    readonly title: string
    readonly detail: string
    readonly isNew: boolean
}

/** The name of one record on its row; one that arrived while the reader was looking enters once. */
export const DeskRowName = (props: DeskRowNameProps): ReactElement => (
    <Fragment reason="external: a record of a simulated vendor's desk">
        <span className={DESK_FRAME.row} data-enter={props.isNew}>
            <span className={DESK_FRAME.name}>{props.title}</span>
            <span className={DESK_FRAME.detail}>{props.detail}</span>
        </span>
    </Fragment>
)
