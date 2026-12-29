import { Text } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { LISTS_CLASS_NAME, PREVIEW_CLASS_NAME, SETTINGS_CLASS_NAME } from "./classNames"

/** The parts of a vendor's tab of settings. */
type VendorSettingsProps = {
    /** What customers see there, then what connects the app. */
    readonly setup: ReactNode
    readonly scenario: ReactNode
    readonly controls: ReactNode
    /** The phone of the vendor; nothing where none exists. */
    readonly preview?: ReactNode
    /** The heading over the phone, given with it. */
    readonly previewTitle?: string
}

/** The one frame of every vendor's settings. */
export const VendorSettings = (props: VendorSettingsProps): ReactElement => (
    <div className={SETTINGS_CLASS_NAME}>
        <div className={LISTS_CLASS_NAME}>
            {props.setup}
            {props.scenario}
            {props.controls}
        </div>
        {props.preview === undefined ? null : (
            <div className={PREVIEW_CLASS_NAME}>
                <Text role="title.section">{props.previewTitle}</Text>
                {props.preview}
            </div>
        )}
    </div>
)
