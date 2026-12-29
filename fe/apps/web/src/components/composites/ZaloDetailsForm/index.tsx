import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { ZaloDetails, ZaloDetailsPage } from "@/modules/types"
import { ZALO_DETAILS } from "./classNames"

/** What the page reports. */
interface ZaloDetailsActions {
    readonly close: () => void
    readonly write: (name: keyof ZaloDetails, value: string) => void
    readonly submit: () => void
}

/** What the page shows and reports. */
type ZaloDetailsFormProps = { readonly props: ZaloDetailsPage; readonly on: ZaloDetailsActions }

type FieldProps = ZaloDetailsFormProps & {
    readonly name: Exclude<keyof ZaloDetails, "gender">
    readonly kind?: "text" | "tel"
    /** How the value is written, where its name does not say it. */
    readonly example?: string
}

const Field = ({ props, on, name, kind = "text", example }: FieldProps): ReactElement => (
    <Fragment reason="external: Zalo">
        <label className={ZALO_DETAILS.field}>
            {props.words[name]}
            <input
                type={kind}
                autoComplete="off"
                placeholder={example}
                value={props.values[name]}
                onChange={(event) => on.write(name, event.target.value)}
            />
        </label>
    </Fragment>
)

const Gender = ({ props, on }: ZaloDetailsFormProps): ReactElement => (
    <Fragment reason="external: Zalo">
        <label className={ZALO_DETAILS.field}>
            {props.words.gender}
            <select value={props.values.gender} onChange={(event) => on.write("gender", event.target.value)}>
                <option value="" />
                {props.genders.map((gender) => (
                    <option key={gender.value} value={gender.value}>
                        {gender.label}
                    </option>
                ))}
            </select>
        </label>
    </Fragment>
)

/** The page over the chat a person writes their details on. Its look is derived: no capture of it was found. */
export const ZaloDetailsForm = (props: ZaloDetailsFormProps): ReactElement => {
    const { on, props: page } = props
    return (
        <Fragment reason="external: Zalo">
            <div className={ZALO_DETAILS.root} role="group" aria-label={page.words.title}>
                <header className={ZALO_DETAILS.header}>
                    <span className={ZALO_DETAILS.back}>
                        <button type="button" aria-label={page.words.close} onClick={on.close}>
                            <PhoneGlyph name="meta/close" />
                        </button>
                    </span>
                    <div className={ZALO_DETAILS.title}>
                        <div className={ZALO_DETAILS.name}>{page.words.title}</div>
                        <div className={ZALO_DETAILS.kind}>{page.account}</div>
                    </div>
                </header>
                <form
                    onSubmit={(event) => {
                        event.preventDefault()
                        on.submit()
                    }}
                >
                    <Field props={page} on={on} name="name" />
                    <Field props={page} on={on} name="phone" kind="tel" />
                    <Field props={page} on={on} name="address" />
                    <div className={ZALO_DETAILS.pair}>
                        <Field props={page} on={on} name="ward" />
                        <Field props={page} on={on} name="city" />
                    </div>
                    <div className={ZALO_DETAILS.pair}>
                        <Field props={page} on={on} name="birthday" example="30/10/1999" />
                        <Gender props={page} on={on} />
                    </div>
                    <button type="submit" className={ZALO_DETAILS.act} disabled={!page.isReady}>
                        {page.words.send}
                    </button>
                </form>
            </div>
        </Fragment>
    )
}
