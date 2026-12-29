import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"

/** What stands on the button, the words for it, and what a press does. */
type PhoneButtonProps = {
    readonly glyph: PhoneGlyphName
    readonly label: string
    /** Left out for a button of the vendor's app that api-sim has nothing for: it stands there, takes no press and says it is not available. */
    readonly onPress?: () => void
    /** Whether what it opens is open; left out for a button that opens nothing. */
    readonly isOpen?: boolean
    /** It sends the form it stands in. */
    readonly isSubmit?: boolean
}

/** A button of a vendor's app that shows a glyph alone; the sheet of the app sizes it. */
export const PhoneButton = (props: PhoneButtonProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button
            type={props.isSubmit === true ? "submit" : "button"}
            aria-label={props.label}
            aria-expanded={props.isOpen}
            disabled={props.onPress === undefined && props.isSubmit !== true}
            onClick={props.onPress}
        >
            <PhoneGlyph name={props.glyph} />
        </button>
    </Fragment>
)
