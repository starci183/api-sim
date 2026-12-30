import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { MisaClose } from "@/components/branches/MisaClose"
import type { DeskSkinProps, WorkbenchField } from "@/modules/types"

/** One field and what it reports. */
interface FieldProps {
    readonly field: WorkbenchField
    readonly change: (name: string, value: string) => void
}

/** One field of the action asked for, as MISA draws it. */
const Field = (props: FieldProps): ReactElement => {
    const { field, change } = props
    const value = String(field.value)
    return (
        <Fragment reason="external: MISA AMIS">
            <label className="misa-field">
                <span>{field.label}</span>
                {field.choices.length === 0 ? (
                    <input value={value} onChange={(event) => change(field.name, event.target.value)} />
                ) : (
                    <select value={value} onChange={(event) => change(field.name, event.target.value)}>
                        {field.choices.map((choice) => (
                            <option key={choice.id} value={choice.id}>
                                {choice.label}
                            </option>
                        ))}
                    </select>
                )}
                {field.error === "" ? null : <span className="misa-why">{field.error}</span>}
            </label>
        </Fragment>
    )
}

/** Which title the drawer of an action wears. */
const titleOf = (actionId: string): string => {
    if (actionId === "misa.fail-booking") return "reasonForm"
    return actionId.includes("item") ? "itemForm" : "customerForm"
}

/** What the form screen is given. */
type MisaFormProps = DeskSkinProps

/** The drawer a record is typed in, over the list it belongs to. */
export const MisaForm = (props: MisaFormProps): ReactElement => {
    const books = props.props.desk.state?.vendor === "misa" ? props.props.desk.state : null
    const { form, job } = props.props
    if (books === null || form === null)
        return <Fragment reason="external: the screen underneath stays in sight">{[]}</Fragment>
    const { ui } = books
    const actionId = job?.ask?.actionId ?? form.actionId
    // the record the job was pressed on stays named by the form; its id is not for a person to type
    const fields = form.rows.flat().filter((field) => !["orgRefid", "customerId", "itemId"].includes(field.name))
    // saved: the drawer closes, as MISA does; refused: it stays and says why
    const send = async (): Promise<void> => {
        if (await props.on.submit()) props.on.back()
    }
    return (
        <Fragment reason="external: MISA AMIS">
            <div className="misa-window misa-window--over">
                <div className="misa-veil misa-veil--side">
                    <section className="misa-drawer">
                        <div className="misa-drawer__head">
                            <b>{ui(titleOf(actionId))}</b>
                            <MisaClose label={ui("close")} close={props.on.back} />
                        </div>
                        {fields.map((field) => (
                            <Field key={field.name} field={field} change={props.on.change} />
                        ))}
                        {form.outcome === null ? null : <output className="misa-outcome">{form.outcome.title}</output>}
                        <span className="misa-grow" />
                        <div className="misa-drawer__foot">
                            <button type="button" className="misa-button" onClick={props.on.back}>
                                {ui("cancel")}
                            </button>
                            <button
                                type="button"
                                className="misa-button misa-button--green"
                                disabled={props.props.isPending}
                                onClick={() => void send()}
                            >
                                {ui("save")}
                            </button>
                        </div>
                    </section>
                </div>
            </div>
        </Fragment>
    )
}
