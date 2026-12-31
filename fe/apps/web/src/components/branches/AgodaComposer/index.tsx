import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { TypedForm } from "@/components/leaves/TypedForm"
import type { AgodaView, DeskSkinActions } from "@/modules/types"
import { AGODA_COMPOSER } from "./classNames"

/** What the composer is given. */
type AgodaComposerProps = {
    readonly view: AgodaView
    readonly bookingId: string
    readonly isPending: boolean
    readonly submit: DeskSkinActions["submit"]
}

/** Where a person of the hotel writes to the guest. */
export const AgodaComposer = (props: AgodaComposerProps): ReactElement => {
    const { composer } = props.view
    return (
        <Fragment reason="external: the simulated vendor's app">
            <TypedForm
                place="agodaComposer"
                send={(text) =>
                    props.submit({
                        action: "messages",
                        body: { bookingId: props.bookingId, text, sender: "property" },
                    })
                }
                fields={
                    <>
                        <input
                            className={AGODA_COMPOSER.write}
                            name="text"
                            maxLength={2800}
                            placeholder={composer.field}
                        />
                        <button type="submit" className={AGODA_COMPOSER.send} disabled={props.isPending}>
                            {composer.send}
                        </button>
                    </>
                }
            />
        </Fragment>
    )
}
