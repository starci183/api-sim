import {
    KiotVietNav,
    KiotVietSearch,
    KiotVietSheet,
    KiotVietToast,
    filled,
    kiotvietOf,
} from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { KV } from "./classNames"
import { KiotVietCustomers } from "./customers"
import { SORTS, foundIn, isFindable } from "./find"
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
    const [query, setQuery] = useState<string | null>(null)
    const [sort, setSort] = useState("newest")
    const [isSorting, setIsSorting] = useState(false)
    const state = kiotvietOf(props.props.desk)
    const kind = props.props.kind.id
    if (state === null || !isListed(kind)) return <div className={KV.app} />
    const { List, tab } = LISTS[kind]
    const { data, words } = state
    const find = isFindable(kind)
        ? { isSearching: query !== null, openSearch: () => setQuery(""), openSort: () => setIsSorting(true) }
        : undefined
    const shown = isFindable(kind) ? foundIn(data, kind, query ?? "", sort) : data
    const orders = isFindable(kind) && isSorting ? SORTS[kind] : null
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.app}>
                {query === null || find === undefined ? null : (
                    <KiotVietSearch
                        value={query}
                        hint={filled(words, `${kind}Hint`)}
                        closeLabel={filled(words, "close")}
                        onChange={setQuery}
                        onClose={() => setQuery(null)}
                    />
                )}
                <List view={props} data={shown} words={words} onUnplayed={say} find={find} />
                <KiotVietNav on={tab} words={words} actions={props.on} />
                {orders === null ? null : (
                    <KiotVietSheet
                        closeLabel={filled(words, "close")}
                        onClose={() => setIsSorting(false)}
                        items={orders.map((id) => ({
                            id,
                            label: filled(words, `sort${id.charAt(0).toUpperCase()}${id.slice(1)}`),
                            icon: id === sort ? ("check" as const) : ("sort" as const),
                            onPress: () => {
                                setSort(id)
                                setIsSorting(false)
                            },
                        }))}
                    />
                )}
                <KiotVietToast key={taps} message={taps > 0 ? filled(words, "notHere") : ""} tone="note" />
            </div>
        </Fragment>
    )
}
