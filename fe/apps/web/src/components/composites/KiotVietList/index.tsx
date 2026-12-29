import { KiotVietNav, KiotVietToast, filled, kiotvietOf } from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { KV } from "./classNames"
import { KiotVietCustomers } from "./customers"
import { KiotVietInvoices } from "./invoices"
import { KiotVietOrders } from "./orders"
import { KiotVietProducts } from "./products"

/** Which list each kind draws, and which place of the tab bar it stands under. */
const LISTS = {
    invoices: { List: KiotVietInvoices, tab: "invoices" },
    orders: { List: KiotVietOrders, tab: "menu" },
    customers: { List: KiotVietCustomers, tab: "menu" },
    products: { List: KiotVietProducts, tab: "products" },
} as const

const isListed = (id: string): id is keyof typeof LISTS => id in LISTS

/** What KiotVietList is given. */
type KiotVietListProps = DeskSkinProps

/** A list of the KiotViet app. */
export const KiotVietList = (props: KiotVietListProps): ReactElement => {
    const [taps, setTaps] = useState(0)
    const say = (): void => setTaps((was) => was + 1)
    const state = kiotvietOf(props.props.desk)
    const kind = props.props.kind.id
    if (state === null || !isListed(kind)) return <div className={KV.app} />
    const { List, tab } = LISTS[kind]
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.app}>
                <List view={props} data={state.data} words={state.words} onUnplayed={say} />
                <KiotVietNav on={tab} words={state.words} actions={props.on} />
                <KiotVietToast key={taps} message={taps > 0 ? filled(state.words, "notHere") : ""} tone="note" />
            </div>
        </Fragment>
    )
}
