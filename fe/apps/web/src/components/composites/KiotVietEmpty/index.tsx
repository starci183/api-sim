import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { KiotVietNav } from "@/components/branches/KiotVietNav"
import { filled, kiotvietOf } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { KV } from "./classNames"

/** What each empty list says, and which place of the tab bar it stands under. */
const EMPTIES = {
    invoices: { title: "invoices", word: "emptyInvoices", icon: "page", tab: "invoices" },
    orders: { title: "orders", word: "emptyOrders", icon: "page", tab: "menu" },
    customers: { title: "customers", word: "emptyCustomers", icon: "user", tab: "menu" },
    products: { title: "goods", word: "emptyGoods", icon: "cube", tab: "products" },
} as const

const isKnown = (id: string): id is keyof typeof EMPTIES => id in EMPTIES

/** What KiotVietEmpty is given. */
type KiotVietEmptyProps = DeskSkinProps

/** A list with nothing on it. */
export const KiotVietEmpty = (props: KiotVietEmptyProps): ReactElement => {
    const state = kiotvietOf(props.props.desk)
    const kind = props.props.kind.id
    if (state === null || !isKnown(kind)) return <div className={KV.app} />
    const { words } = state
    const empty = EMPTIES[kind]
    const add = (): void => {
        if (kind === "customers")
            props.on.ask("kiotviet.add-customer", { name: "", contactNumber: "", address: "", comments: "" })
        else props.on.go("sale")
    }
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.app}>
                <KiotVietBar
                    title={filled(words, empty.title)}
                    leave={{ label: filled(words, "back"), icon: "back", go: () => props.on.go("menu") }}
                />
                <div className={KV.empty}>
                    <span className={KV.ball}>
                        <KiotVietGlyph name={empty.icon} />
                    </span>
                    <span className={KV.name}>{filled(words, empty.word)}</span>
                    <span className={KV.meta}>{filled(words, `${empty.word}Hint`)}</span>
                </div>
                {kind === "products" ? null : (
                    <button type="button" className={KV.fab} aria-label={filled(words, empty.title)} onClick={add}>
                        <KiotVietGlyph name="plus" />
                    </button>
                )}
                <KiotVietNav on={empty.tab} words={words} actions={props.on} />
            </div>
        </Fragment>
    )
}
