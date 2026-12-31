import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import type { DeskSkinProps, WorkbenchField } from "@/modules/types"

/** What a skin's screen is given. */
type ExpediaDeskSheetProps = Readonly<DeskSkinProps>

type ControlProps = { readonly field: WorkbenchField; readonly onChange: (value: string) => void }

const Control = ({ field, onChange }: ControlProps): ReactElement => {
    const value = String(field.value ?? "")
    return (
        <Fragment reason="external: the simulated vendor's app">
            {field.choices.length > 0 ? (
                <select value={value} onChange={(event) => onChange(event.target.value)}>
                    {field.choices.map((choice) => (
                        <option key={choice.id} value={choice.id}>
                            {choice.label}
                        </option>
                    ))}
                </select>
            ) : null}
            {field.choices.length === 0 && field.look === "prose" ? (
                <textarea rows={3} value={value} onChange={(event) => onChange(event.target.value)} />
            ) : null}
            {field.choices.length === 0 && field.look !== "prose" ? (
                <input
                    inputMode={field.look === "number" ? "numeric" : "text"}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                />
            ) : null}
        </Fragment>
    )
}

/** Sends the form and, once the simulator has taken it, goes back to the screen it was opened on. */
const send = async (on: DeskSkinProps["on"]): Promise<void> => {
    if (await on.submit()) on.back()
}

/** The fields of the action asked for, such as a change of the stay a guest asks for. */
const formOf = (props: DeskSkinProps, words: Readonly<Record<string, string>>): ReactElement => {
    const { form, isPending } = props.props
    const { on } = props
    const title = form?.actions.find((each) => each.id === form.actionId)?.label ?? ""
    return (
        <form
            className="site-exp-desk__sheet"
            onSubmit={(event) => {
                event.preventDefault()
                void send(on)
            }}
        >
            <h3>
                {title}
                <button type="button" aria-label={words.close} onClick={on.back}>
                    <HotelGlyph name="close" />
                </button>
            </h3>
            {form?.rows.flat().map((field) => (
                <label key={field.name}>
                    {field.label}
                    <Control field={field} onChange={(value) => on.change(field.name, value)} />
                    {field.error === "" ? null : <span role="alert">{field.error}</span>}
                </label>
            ))}
            <button type="submit" className="site-exp-desk__button" data-fill="true" disabled={isPending}>
                {form?.sendLabel}
            </button>
        </form>
    )
}

/** The question before a booking or a response is taken back. */
const questionOf = (props: DeskSkinProps, words: Readonly<Record<string, string>>): ReactElement => (
    <div className="site-exp-desk__sheet" role="alertdialog" aria-label={props.props.job?.label}>
        <h3>{props.props.job?.label}</h3>
        <p className="site-exp-desk__quiet">{props.props.row?.title}</p>
        <div className="site-exp-desk__pair">
            <button type="button" className="site-exp-desk__button" onClick={props.on.back}>
                {words.keep}
            </button>
            <button type="button" className="site-exp-desk__button" data-fill="true" onClick={props.on.confirm}>
                {words.yes}
            </button>
        </div>
    </div>
)

/** The sheet over a screen of the Expedia partner app: a form, or a yes. */
export const ExpediaDeskSheet = (props: ExpediaDeskSheetProps): ReactElement | null => {
    const { state } = props.props.desk
    if (state?.vendor !== "expedia") return null
    const { words } = state.data
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className="site-exp-desk site-exp-desk--over">
                <div className="site-exp-desk__shade">
                    {props.props.job?.ask === null ? questionOf(props, words) : formOf(props, words)}
                </div>
            </div>
        </Fragment>
    )
}
