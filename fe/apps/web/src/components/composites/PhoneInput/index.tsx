import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The words of the empty field, what stands in it, and where the writing goes. */
type PhoneInputProps = { readonly label: string; readonly value: string; readonly onWrite: (text: string) => void }

/** The field of a vendor's app a message is written in; the sheet of the app sizes it. */
export const PhoneInput = (props: PhoneInputProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <input
            aria-label={props.label}
            placeholder={props.label}
            value={props.value}
            autoComplete="off"
            onChange={(event) => props.onWrite(event.target.value)}
        />
    </Fragment>
)
