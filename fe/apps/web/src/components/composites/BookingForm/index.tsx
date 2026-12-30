import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingScreen } from "@/components/branches/BookingScreen"
import { bookingSay } from "@/modules/i18n"
import type { DeskSkinProps, WorkbenchField } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

type ControlProps = { readonly field: WorkbenchField; readonly onChange: (value: string) => void }

const Control = ({ field, onChange }: ControlProps): ReactElement => {
    const value = typeof field.value === "string" ? field.value : ""
    return (
        <Fragment reason="external: the simulated vendor's app">
            {field.choices.length === 0 ? (
                <input
                    className={BOOKING_UI.input}
                    inputMode={field.look === "number" ? "numeric" : "text"}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                />
            ) : (
                <select className={BOOKING_UI.input} value={value} onChange={(event) => onChange(event.target.value)}>
                    {field.choices.map((choice) => (
                        <option key={choice.id} value={choice.id}>
                            {choice.label}
                        </option>
                    ))}
                </select>
            )}
        </Fragment>
    )
}

type BookingFormProps = DeskSkinProps

/** What the guest fills in to change a stay or to review it. */
export const BookingForm = (props: BookingFormProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    const { form, isPending } = props.props
    const title = form?.actions.find((each) => each.id === form.actionId)?.label ?? ""
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                isSheet
                title={title}
                back={{ label: say("close"), onPress: props.on.back }}
                body={
                    <form
                        className={BOOKING_UI.section}
                        onSubmit={(event) => {
                            event.preventDefault()
                            void props.on.submit()
                        }}
                    >
                        {form?.rows.flat().map((field) => (
                            <label key={field.name} className={BOOKING_UI.label}>
                                {field.label}
                                <Control field={field} onChange={(value) => props.on.change(field.name, value)} />
                                {field.error === "" ? null : <span className={BOOKING_UI.error}>{field.error}</span>}
                            </label>
                        ))}
                        {form === null || form.outcome === null ? null : <output>{form.outcome.title}</output>}
                        <button type="submit" className={BOOKING_UI.button} disabled={isPending}>
                            {form?.sendLabel}
                        </button>
                    </form>
                }
            />
        </Fragment>
    )
}
