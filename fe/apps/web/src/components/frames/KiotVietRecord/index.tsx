import { KiotVietNotice } from "@/components/leaves/KiotVietNotice"
import { filled, kiotvietOf } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { KiotVietCustomer } from "@/components/composites/KiotVietCustomer"
import { KiotVietInvoice } from "@/components/composites/KiotVietInvoice"
import { KiotVietOrder } from "@/components/composites/KiotVietOrder"
import { KiotVietProduct } from "@/components/composites/KiotVietProduct"
import { KV } from "./classNames"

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
                    headOf={(open) => ({
                        leave: { label: state.words.back ?? "", icon: "back", go: props.on.back },
                        actions: [{ label: state.words.more ?? "", icon: "more", onPress: open }],
                    })}
                    jobOf={(id) => props.props.row?.jobs.find((each) => each.id === id)}
                    press={(job) => {
                        if (job !== undefined && props.props.row !== null) props.on.press(props.props.row.id, job)
                    }}
                    onUnplayed={() => setTaps((was) => was + 1)}
                />
                <KiotVietNotice key={taps} message={taps > 0 ? filled(state.words, "notHere") : ""} tone="note" />
            </div>
        </Fragment>
    )
}
