import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"

/** What a skin's screen is given. */
type DynamicsConfirmProps = Readonly<DeskSkinProps>

/** The question before a job that takes something away: disqualify a lead, delete a contact. */
export const DynamicsConfirm = (props: DynamicsConfirmProps): ReactElement | null => {
    const { desk, job, row } = props.props
    if (desk.state?.vendor !== "dynamics365" || job === null) return null
    const { words } = desk.state
    const title = (job.id === "delete" ? words.delete : words.disqualify) ?? ""
    return (
        <Fragment reason="external: Microsoft Dynamics 365 Sales Hub, simulated">
            <div className="dynamics-scrim" data-kind="dialog">
                <dialog open className="dynamics-pane" aria-label={title}>
                    <h2>{title}</h2>
                    <p>{row?.title}</p>
                    <footer>
                        <button type="button" data-primary="true" onClick={props.on.confirm}>
                            {words.ok}
                        </button>
                        <button type="button" onClick={props.on.back}>
                            {words.cancel}
                        </button>
                    </footer>
                </dialog>
            </div>
        </Fragment>
    )
}
