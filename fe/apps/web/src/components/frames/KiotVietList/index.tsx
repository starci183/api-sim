import { KiotVietNav } from "@/components/branches/KiotVietNav"
import { KiotVietSearch } from "@/components/branches/KiotVietSearch"
import { KiotVietSheet } from "@/components/branches/KiotVietSheet"
import { KiotVietNotice } from "@/components/leaves/KiotVietNotice"
import { filled, kiotvietOf, SORTS, isFindable, foundCustomers, foundInvoices, foundProducts } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps, KiotVietStateData } from "@/modules/types"
import { KiotVietCustomers } from "@/components/composites/KiotVietCustomers"
import { KiotVietInvoices } from "@/components/composites/KiotVietInvoices"
import { KiotVietOrders } from "@/components/composites/KiotVietOrders"
import { KiotVietProducts } from "@/components/composites/KiotVietProducts"
import { KV } from "./classNames"

/** Which list each kind draws, and which place of the tab bar it stands under. */
const LISTS = {
    invoices: { List: KiotVietInvoices, tab: "invoices" },
    orders: { List: KiotVietOrders, tab: "menu" },
    customers: { List: KiotVietCustomers, tab: "menu" },
    products: { List: KiotVietProducts, tab: "products" },
} as const

const isListed = (id: string): id is keyof typeof LISTS => id in LISTS

/** The store with the rows of the open list narrowed to the query and put in the chosen order. */
const shownOf = (data: KiotVietStateData, kind: string, query: string, sort: string): KiotVietStateData => {
    if (kind === "invoices") return { ...data, invoices: foundInvoices(data.invoices, query, sort) }
    if (kind === "customers") return { ...data, customers: foundCustomers(data.customers, query, sort) }
    if (kind === "products") return { ...data, products: foundProducts(data.products, query, sort) }
    return data
}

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
    const shown = shownOf(data, kind, query ?? "", sort)
    // the head of a list reached from the menu: the way back to it, and the two tools the app shows
    const head = {
        leave: { label: words.back ?? "", icon: "back" as const, go: () => props.on.go("menu") },
        actions: (["search", "sort"] as const).map((icon) => {
            const open = icon === "search" ? find?.openSearch : find?.openSort
            const isOff = open === undefined
            const word = icon === "search" ? "find" : "sortBy"
            return { label: words[isOff ? "notHere" : word] ?? "", icon, isOff, onPress: open ?? say }
        }),
    }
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
                <List view={props} data={shown} words={words} onUnplayed={say} find={find} head={head} />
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
                <KiotVietNotice key={taps} message={taps > 0 ? filled(words, "notHere") : ""} tone="note" />
            </div>
        </Fragment>
    )
}
