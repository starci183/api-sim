import { KiotVietToast, filled, kiotvietOf } from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { KV } from "./classNames"
import { KiotVietCustomer } from "./customer"
import { KiotVietInvoice } from "./invoice"
import { KiotVietOrder } from "./order"
import { KiotVietProduct } from "./product"

const RECORDS = {
    invoices: KiotVietInvoice,
    orders: KiotVietOrder,
    customers: KiotVietCustomer,
    products: KiotVietProduct,
} as const

const isRecorded = (id: string): id is keyof typeof RECORDS => id in RECORDS

/** What KiotVietRecord is given. */
type KiotVietRecordProps = DeskSkinProps

/** One record of the KiotViet app, pushed over its list. */
export const KiotVietRecord = (props: KiotVietRecordProps): ReactElement => {
    const [taps, setTaps] = useState(0)
    const state = kiotvietOf(props.props.desk)
    const kind = props.props.kind.id
    if (state === null || !isRecorded(kind)) return <div className={KV.app} />
    const Record = RECORDS[kind]
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.app}>
                {props.props.failed === null ? null : <div className={KV.failed}>{props.props.failed.label}</div>}
                <Record
                    key={props.props.row?.id}
                    view={props}
                    data={state.data}
                    words={state.words}
                    onUnplayed={() => setTaps((was) => was + 1)}
                />
                <KiotVietToast key={taps} message={taps > 0 ? filled(state.words, "notHere") : ""} tone="note" />
            </div>
        </Fragment>
    )
}
