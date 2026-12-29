import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import type { MisaDeskState } from "@/modules/types"
import { Close } from "./pieces"

/** Which of the two is up, and how each is put away. */
interface PopupsProps {
    readonly ui: MisaDeskState["ui"]
    readonly isBooking: boolean
    readonly hasNotice: boolean
    readonly closeBooking: () => void
    readonly closeNotice: () => void
}

/** The dialog while a booking is made, then the notice that says it is done. */
export const Popups = (props: PopupsProps): ReactElement => {
    const { ui } = props
    return (
        <Fragment reason="external: MISA AMIS">
            {props.isBooking ? (
                <div className="misa-veil">
                    <dialog open className="misa-dialog">
                        <div className="misa-dialog__title">
                            <MisaGlyph name="warning" />
                            <b>{ui("bookingTitle")}</b>
                        </div>
                        <p>{ui("bookingText")}</p>
                        <button type="button" className="misa-button misa-button--green" onClick={props.closeBooking}>
                            {ui("close")}
                        </button>
                    </dialog>
                </div>
            ) : null}
            {!props.isBooking && props.hasNotice ? (
                <aside className="misa-notices" aria-live="polite">
                    <div className="misa-notices__head">
                        <b>{ui("notices")}</b>
                        <Close label={ui("close")} close={props.closeNotice} />
                    </div>
                    <p className="misa-note">{ui("noticeText")}</p>
                    <button type="button" className="misa-button misa-narrow" onClick={props.closeNotice}>
                        {ui("close")}
                    </button>
                </aside>
            ) : null}
        </Fragment>
    )
}
