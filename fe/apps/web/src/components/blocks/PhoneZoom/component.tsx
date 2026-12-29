import { IconButton, Tooltip } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ICON_SOURCES } from "@/components/leaves/Icon"

/** What the button says now. */
export interface PhoneZoomView {
    readonly label: string
    readonly isZoomed: boolean
}

/** What it does. */
export interface PhoneZoomActions {
    readonly toggle: () => void
}

/** Props for {@link PhoneZoomBase}. */
export type PhoneZoomBaseProps = { readonly props: PhoneZoomView; readonly on: PhoneZoomActions }

/** The button at a phone: it opens the phone over the whole window, and brings it back. Its words stand beside it, never over the phone. */
export const PhoneZoomBase = (props: PhoneZoomBaseProps): ReactElement => (
    <Tooltip
        content={props.props.label}
        placement="end"
        trigger={
            <IconButton
                source={props.props.isZoomed ? ICON_SOURCES.reduce : ICON_SOURCES.enlarge}
                label={props.props.label}
                onPress={props.on.toggle}
            />
        }
    />
)
