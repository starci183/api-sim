import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** The line a message is written in: its field and buttons, and what sending does. */
type PhoneFormProps = { readonly children: ReactNode; readonly onSubmit: () => void }

/** The form at the foot of a chat in a vendor's app; the sheet of the app lays it out. */
export const PhoneForm = (props: PhoneFormProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <form
            onSubmit={(event) => {
                event.preventDefault()
                props.onSubmit()
            }}
        >
            {props.children}
        </form>
    </Fragment>
)
