import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { AgodaView, DeskSkinActions } from "@/modules/types"
import { AGODA_COMPOSER } from "./classNames"

/** What the composer is given. */
type AgodaComposerProps = {
    readonly view: AgodaView
    readonly bookingId: string
    readonly isPending: boolean
    readonly submit: DeskSkinActions["submit"]
}

/** Sends what a person of the hotel typed under a thread, and empties the field once it is taken. */
const write = async (form: HTMLFormElement, bookingId: string, submit: DeskSkinActions["submit"]): Promise<void> => {
    const value = new FormData(form).get("text")
    const text = typeof value === "string" ? value.trim() : ""
    if (text === "") return
    if (await submit({ action: "messages", body: { bookingId, text, sender: "property" } })) form.reset()
}

/** Where a person of the hotel writes to the guest. */
export const AgodaComposer = (props: AgodaComposerProps): ReactElement => {
    const { composer } = props.view
    return (
        <Fragment reason="external: the simulated vendor's app">
            <form
                className={AGODA_COMPOSER.composer}
                onSubmit={(event) => {
                    event.preventDefault()
                    void write(event.currentTarget, props.bookingId, props.submit)
                }}
            >
                <input className={AGODA_COMPOSER.write} name="text" maxLength={2800} placeholder={composer.field} />
                <button type="submit" className={AGODA_COMPOSER.send} disabled={props.isPending}>
                    {composer.send}
                </button>
            </form>
        </Fragment>
    )
}
