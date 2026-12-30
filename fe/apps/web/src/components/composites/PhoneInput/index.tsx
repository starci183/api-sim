import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"

/** The words of the empty field, what stands in it, and where the writing goes. */
type PhoneInputProps = { readonly label: string; readonly value: string; readonly onWrite: (text: string) => void }

/**
 * The field of a vendor's app a message is written in; the sheet of the app sizes it. `data-pressed` says that a pointer put the
 * caret there, so a sheet can draw the ring of the focus for the keyboard alone.
 */
export const PhoneInput = (props: PhoneInputProps): ReactElement => {
    const [isPressed, setIsPressed] = useState(false)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <input
                aria-label={props.label}
                placeholder={props.label}
                value={props.value}
                autoComplete="off"
                data-pressed={isPressed}
                onPointerDown={() => setIsPressed(true)}
                onBlur={() => setIsPressed(false)}
                onChange={(event) => props.onWrite(event.target.value)}
            />
        </Fragment>
    )
}
