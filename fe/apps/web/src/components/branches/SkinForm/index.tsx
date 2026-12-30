import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinActions, DeskSkinView, WorkbenchField } from "@/modules/types"
import { SKIN_FORM } from "./classNames"

/** The open action of a vendor's app: its name, its fields drawn as that app draws them, and how sending it ended. */
type SkinFormProps = {
    readonly app: "haravan" | "sapo"
    readonly view: DeskSkinView
    readonly actions: DeskSkinActions
}

/** The name of the action whose form is open. */
export const skinFormTitle = (view: DeskSkinView): string =>
    view.form?.actions.find((each) => each.id === view.form?.actionId)?.label ?? ""

type FieldProps = { readonly field: WorkbenchField; readonly onChange: (value: string) => void }

const Control = ({ field, onChange }: FieldProps): ReactElement => {
    const value = typeof field.value === "string" ? field.value : ""
    if (field.choices.length === 0) {
        return (
            <input
                className={SKIN_FORM.input}
                inputMode={field.look === "number" ? "numeric" : "text"}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
        )
    }
    return (
        <select className={SKIN_FORM.input} value={value} onChange={(event) => onChange(event.target.value)}>
            {field.choices.map((choice) => (
                <option key={choice.id} value={choice.id}>
                    {choice.label}
                </option>
            ))}
        </select>
    )
}

/** Sends the form and, once the simulator has taken it, goes back to the screen it was opened on. */
const sendThenLeave = async (actions: DeskSkinActions): Promise<void> => {
    if (await actions.submit()) actions.back()
}

/** The open form of an action, in the app's own look. */
export const SkinForm = (props: SkinFormProps): ReactElement => {
    const { form, isPending } = props.view
    return (
        <Fragment reason="external: the simulated vendor's app">
            <form
                className={SKIN_FORM.root}
                data-app={props.app}
                onSubmit={(event) => {
                    event.preventDefault()
                    void sendThenLeave(props.actions)
                }}
            >
                {form?.rows.flat().map((field) => (
                    <label key={field.name} className={SKIN_FORM.field}>
                        {field.label}
                        <Control field={field} onChange={(value) => props.actions.change(field.name, value)} />
                        {field.error === "" ? null : <span className={SKIN_FORM.note}>{field.error}</span>}
                    </label>
                ))}
                {form === null || form.outcome === null ? null : (
                    <output className={SKIN_FORM.note}>{form.outcome.title}</output>
                )}
                <button type="submit" className={SKIN_FORM.send} disabled={isPending}>
                    {form?.sendLabel}
                </button>
            </form>
        </Fragment>
    )
}
