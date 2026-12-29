import type { ReactElement, ReactNode } from "react"
import {
    ACT_CLASS_NAME,
    CONTROLS_CLASS_NAME,
    LEAD_CLASS_NAME,
    NOTICE_CLASS_NAME,
    RECEIVED_CLASS_NAME,
    REST_CLASS_NAME,
    SCENARIO_CLASS_NAME,
    WORKBENCH_CLASS_NAME,
} from "./classNames"

/** The parts of a vendor's workbench. */
type VendorWorkspaceProps = {
    /** The thing one does as an invented person. */
    readonly act: ReactNode
    /** The missing webhook address, or nothing. */
    readonly notice: ReactNode
    readonly scenario: ReactNode
    readonly received: ReactNode
    readonly controls: ReactNode
}

/** The one frame of the five workbenches: two columns, or one in the order a phone reads them. */
export const VendorWorkspace = (props: VendorWorkspaceProps): ReactElement => (
    <div className={WORKBENCH_CLASS_NAME}>
        <div className={LEAD_CLASS_NAME}>
            <div className={ACT_CLASS_NAME}>{props.act}</div>
            <div className={CONTROLS_CLASS_NAME}>{props.controls}</div>
        </div>
        <div className={REST_CLASS_NAME}>
            <div className={SCENARIO_CLASS_NAME}>{props.scenario}</div>
            <div className={NOTICE_CLASS_NAME}>{props.notice}</div>
            <div className={RECEIVED_CLASS_NAME}>{props.received}</div>
        </div>
    </div>
)
