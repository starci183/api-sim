import { sapoSay, SapoScreen } from "@/components/branches/SapoScreen"
import { SapoPartsIconButton, SapoPartsToast } from "@/components/leaves/SapoParts"
import { SapoTabs } from "@/components/branches/SapoTabs"
import { SAPO_UI } from "@/modules/config"
import { SapoGlyph } from "@/components/leaves/SapoGlyph"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement, type ReactNode } from "react"
import type { DeskRow, DeskSkinProps, SapoStateOrder } from "@/modules/types"
import { SapoListActs, SapoListSearch, SapoListTabs, SapoListOrder, SapoListPlain, ORDER_TABS } from "./component"

const TAB_OF: Readonly<Record<string, "orders" | "more">> = { orders: "orders", customers: "more" }

const matches = (typed: string, ...texts: ReadonlyArray<string>): boolean =>
    texts.join(" ").toLocaleLowerCase("vi").includes(typed.trim().toLocaleLowerCase("vi"))

/** The rows the search and the tab leave, each in the shape of its kind. */
const itemsOf = (
    list: DeskSkinProps,
    rows: ReadonlyArray<DeskRow>,
    typed: string,
    keeps: (order: SapoStateOrder) => boolean,
): ReadonlyArray<ReactNode> => {
    const t = sapoSay(list.props.desk)
    const state = list.props.desk.state?.vendor === "sapo" ? list.props.desk.state.data : null
    return rows.flatMap((row) => {
        const order =
            list.props.kind.id === "orders" ? state?.orders.find((each) => String(each.id) === row.id) : undefined
        const common = { isNew: list.props.newRowIds.includes(row.id), onOpen: () => list.on.openRow(row.id) }
        if (order === undefined) {
            return matches(typed, row.title, row.detail) ? [<SapoListPlain key={row.id} row={row} {...common} />] : []
        }
        const isShown = keeps(order) && matches(typed, order.name, row.title, order.customer?.email ?? "")
        return isShown ? [<SapoListOrder key={row.id} order={order} t={t} {...common} />] : []
    })
}

/** What the round plus makes: a sale for orders, a customer's form for customers; goods have none. */
const addOf = (list: DeskSkinProps): (() => void) | undefined => {
    if (list.props.kind.id === "orders") return () => list.on.go("pos")
    if (list.props.kind.id === "customers") return () => list.on.ask("sapo.customer", {})
    return undefined
}

type SapoListProps = DeskSkinProps

/** The records of one kind: a search, for orders the tabs and their count, the rows and the round plus. */
export const SapoList = (props: SapoListProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const { kind } = props.props
    const [typed, setTyped] = useState("")
    const [tabId, setTabId] = useState<string>("all")
    const [isOldestFirst, setIsOldestFirst] = useState(false)
    const [presses, setPresses] = useState(0)
    const soon = (): void => setPresses((count) => count + 1)
    const isOrders = kind.id === "orders"
    const rows = isOldestFirst ? kind.rows.toReversed() : kind.rows
    const tab = ORDER_TABS.find((each) => each.id === tabId) ?? ORDER_TABS[0]
    const items = itemsOf(props, rows, typed, tab.keeps)
    const emptyWords = kind.rows.length === 0 ? kind.empty : t("noMatch")
    const add = addOf(props)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <SapoScreen
                title={kind.label}
                left={
                    <SapoPartsIconButton
                        label={t("back")}
                        icon={<SapoGlyph name="back" size={24} />}
                        onPress={() => props.on.go(isOrders ? "orders" : "overview")}
                    />
                }
                right={<SapoListActs t={t} onTurn={() => setIsOldestFirst(!isOldestFirst)} onSoon={soon} />}
                foot={
                    <>
                        <SapoPartsToast presses={presses} label={t("soon")} />
                        <SapoTabs
                            say={t}
                            current={TAB_OF[kind.id] ?? "products"}
                            onOpen={(id) => {
                                if (id === "products") props.on.openKind("products")
                                else props.on.go(id === "home" ? "overview" : id)
                            }}
                        />
                    </>
                }
                body={
                    <>
                        <SapoListSearch t={t} typed={typed} isOrders={isOrders} onType={setTyped} onSoon={soon} />
                        {isOrders ? (
                            <SapoListTabs t={t} current={tab.id} count={items.length} onTab={setTabId} />
                        ) : null}
                        {items.length === 0 ? <p className={SAPO_UI.section}>{emptyWords}</p> : items}
                        {add === undefined ? null : (
                            <button
                                type="button"
                                className={SAPO_UI.fab}
                                aria-label={t(isOrders ? "newOrder" : "newCustomer")}
                                onClick={add}
                            >
                                <SapoGlyph name="plus" size={28} tile={56} isRound />
                            </button>
                        )}
                    </>
                }
            />
        </Fragment>
    )
}
