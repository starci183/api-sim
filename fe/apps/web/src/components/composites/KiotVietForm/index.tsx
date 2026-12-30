import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { filled, kiotvietOf } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps, SimulationActionBody, WorkbenchField } from "@/modules/types"
import { KV } from "./classNames"

/** What one form of the app is: its name, the fields its action sends and the ones the person sees. */
interface Shape {
    readonly title: string
    readonly sent: ReadonlyArray<string>
    readonly seen: ReadonlyArray<string>
}

/** The forms by the action each sends. */
const FORMS: Readonly<Record<string, Shape>> = {
    "add-customer": {
        title: "newCustomer",
        sent: ["name", "contactNumber", "address", "comments"],
        seen: ["name", "contactNumber", "address", "comments"],
    },
    "edit-customer": {
        title: "editCustomer",
        sent: ["customerId", "name", "contactNumber", "address", "comments"],
        seen: ["name", "contactNumber", "address", "comments"],
    },
    "change-price": { title: "editPrice", sent: ["productId", "basePrice"], seen: ["basePrice"] },
    "receive-stock": { title: "receiveStock", sent: ["branchId", "productId", "quantity"], seen: ["quantity"] },
}

/** What the app calls each field. */
const LABELS: Readonly<Record<string, string>> = {
    name: "fullName",
    contactNumber: "phone",
    address: "address",
    comments: "note",
    basePrice: "newPrice",
    quantity: "quantity",
}

/** The fields that hold a number. */
const NUMBERS: ReadonlySet<string> = new Set(["basePrice", "quantity"])

/** What KiotVietForm is given. */
type KiotVietFormProps = DeskSkinProps

/** A form of the app: a new or changed customer, a price, goods that arrive. */
export const KiotVietForm = (props: KiotVietFormProps): ReactElement => {
    const [isFailed, setIsFailed] = useState(false)
    const state = kiotvietOf(props.props.desk)
    const actionId = props.props.job?.ask?.actionId.replace("kiotviet.", "") ?? ""
    const shape = FORMS[actionId]
    if (state === null || shape === undefined || props.props.form === null) return <div className={KV.app} />
    const { words } = state
    const fields: ReadonlyArray<WorkbenchField> = props.props.form.rows.flat()
    const save = async (): Promise<void> => {
        const body: SimulationActionBody = Object.fromEntries(
            fields
                .filter((field) => shape.sent.includes(field.name) && field.value !== "")
                .map((field) => [field.name, NUMBERS.has(field.name) ? Number(field.value) : String(field.value)]),
        )
        const isDone = await props.on.submit({ action: actionId, body })
        setIsFailed(!isDone)
        if (isDone) props.on.back()
    }
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.app}>
                {isFailed ? <div className={KV.failed}>{filled(words, "failed")}</div> : null}
                <KiotVietBar
                    title={filled(words, shape.title)}
                    leave={{ label: filled(words, "close"), icon: "close", go: props.on.back }}
                    actions={[
                        {
                            label: filled(words, "save"),
                            onPress: () => void save(),
                            isDisabled: props.props.isPending,
                        },
                    ]}
                />
                <div className={KV.body}>
                    <div className={KV.card}>
                        <span className={KV.avatar} data-large="true">
                            <KiotVietGlyph name="camera" />
                        </span>
                        {shape.seen
                            .flatMap((name) => fields.filter((field) => field.name === name))
                            .map((field) => (
                                <label key={field.name} className={KV.field}>
                                    <span>{filled(words, LABELS[field.name] ?? "")}</span>
                                    <input
                                        value={String(field.value)}
                                        inputMode={NUMBERS.has(field.name) ? "numeric" : "text"}
                                        onChange={(event) => props.on.change(field.name, event.target.value)}
                                    />
                                </label>
                            ))}
                    </div>
                </div>
            </div>
        </Fragment>
    )
}
