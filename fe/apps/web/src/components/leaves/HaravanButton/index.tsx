import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { HARAVAN_UI } from "@/modules/config"

interface HaravanButtonProps {
    readonly label: string
    readonly look?: "grey" | "primary" | "danger"
    /** A part that is not played: it answers with a line and no more. */
    readonly isDimmed?: boolean
    readonly glyph?: ReactNode
    readonly isDisabled?: boolean
    readonly onPress: () => void
}

/** A button as the admin draws it. */
export const HaravanButton = (props: HaravanButtonProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button
            type="button"
            className={HARAVAN_UI.button}
            data-look={props.look ?? "grey"}
            data-off={props.isDimmed === true ? "true" : undefined}
            disabled={props.isDisabled}
            onClick={props.onPress}
        >
            {props.glyph}
            {props.label}
        </button>
    </Fragment>
)
