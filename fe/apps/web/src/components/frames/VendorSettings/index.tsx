import type { ReactElement, ReactNode } from "react"
import { FOLDED_CLASS_NAME, SETTINGS_CLASS_NAME } from "./classNames"

/** The parts of a vendor's tab of settings. */
type VendorSettingsProps = {
    /** What connects the app: the address, then the keys. */
    readonly connect: ReactNode
    readonly scenario: ReactNode
    /** What customers see there and what is seldom changed. */
    readonly more: ReactNode
    readonly controls: ReactNode
}

/** The one frame of every vendor's settings, in the order a person works through them. */
export const VendorSettings = (props: VendorSettingsProps): ReactElement => (
    <div className={SETTINGS_CLASS_NAME}>
        {props.connect}
        {props.scenario}
        <div className={FOLDED_CLASS_NAME}>
            {props.more}
            {props.controls}
        </div>
    </div>
)
