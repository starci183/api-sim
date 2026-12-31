import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { TYPED_FORM } from "./classNames"

/** Where the form stands, what is done with the words typed in it, and what is drawn in it. */
interface TypedFormProps {
    readonly place: keyof typeof TYPED_FORM
    /** Sends the words; resolves true once they are taken, which empties the form. */
    readonly send: (text: string) => Promise<boolean>
    /** The field named `text` and the button that sends it. */
    readonly fields: ReactElement
}

/** Sends what a person typed in the `text` field, and empties the form once it is taken. */
const write = async (form: HTMLFormElement, send: TypedFormProps["send"]): Promise<void> => {
    const value = new FormData(form).get("text")
    const text = typeof value === "string" ? value.trim() : ""
    if (text === "") return
    if (await send(text)) form.reset()
}

/** A form of a simulated app that sends one typed text. */
export const TypedForm = (props: TypedFormProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <form
            className={TYPED_FORM[props.place]}
            onSubmit={(event) => {
                event.preventDefault()
                void write(event.currentTarget, props.send)
            }}
        >
            {props.fields}
        </form>
    </Fragment>
)
