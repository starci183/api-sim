import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import type { DeskSkinProps } from "@/modules/types"

/** What the dialog is given. */
type MisaDialogProps = DeskSkinProps

/** The question before something is deleted. */
export const MisaDialog = (props: MisaDialogProps): ReactElement => {
    const books = props.props.desk.state?.vendor === "misa" ? props.props.desk.state : null
    const { row, job } = props.props
    if (books === null) return <Fragment reason="external: the screen underneath stays in sight">{[]}</Fragment>
    const { ui } = books
    return (
        <Fragment reason="external: MISA AMIS">
            <div className="misa-window misa-window--over">
                <div className="misa-veil">
                    <dialog open className="misa-dialog">
                        <div className="misa-dialog__title">
                            <MisaGlyph name="warning" />
                            <b>{ui(`deleteTitle_${props.props.kind.id}`)}</b>
                        </div>
                        <p>{ui("deleteText", { name: row?.title ?? "" })}</p>
                        <div className="misa-dialog__foot">
                            <button type="button" className="misa-button" onClick={props.on.back}>
                                {ui("cancel")}
                            </button>
                            <button type="button" className="misa-button misa-button--green" onClick={props.on.confirm}>
                                {job?.label}
                            </button>
                        </div>
                    </dialog>
                </div>
            </div>
        </Fragment>
    )
}
