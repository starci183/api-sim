import { haravanLogo, haravanSay, haravanWaiting, HaravanScreen } from "@/components/branches/HaravanScreen"
import { HaravanButton } from "@/components/leaves/HaravanButton"
import { HaravanGlyph } from "@/components/leaves/HaravanGlyph"
import { HARAVAN_UI } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskRow, DeskSkinProps } from "@/modules/types"
import { HARAVAN_TABS, HaravanListBars, HaravanListRows } from "./component"

const ORDERS_PAGE: HaravanPage = {
    title: "list",
    make: "newOrder",
    action: "haravan.pos-sale",
    tabs: HARAVAN_TABS.map((tab) => tab.id),
}

const PAGES: Readonly<Record<string, HaravanPage>> = {
    customers: { title: "customers", make: "newCustomer", action: "haravan.customer", tabs: ["allCustomers"] },
    products: { title: "productList", make: "", action: "", tabs: ["allProducts"] },
}

/** How the list page of one kind is headed. */
interface HaravanPage {
    readonly title: string
    /** The words of the button that makes one; empty for none. */
    readonly make: string
    readonly action: string
    readonly tabs: ReadonlyArray<string>
}

/** The rows the tab and the search leave. */
const shownOf = (list: DeskSkinProps, tabId: string, typed: string): ReadonlyArray<DeskRow> => {
    const state = list.props.desk.state?.vendor === "haravan" ? list.props.desk.state.data : null
    const tab = HARAVAN_TABS.find((each) => each.id === tabId)
    const wanted = typed.trim().toLocaleLowerCase("vi")
    return list.props.kind.rows.filter((row) => {
        const order = list.props.kind.id === "orders" ? state?.orders.find((each) => String(each.id) === row.id) : null
        const isKept = !order || tab === undefined || tab.keeps(order)
        return isKept && `${order?.name ?? ""} ${row.title} ${row.detail}`.toLocaleLowerCase("vi").includes(wanted)
    })
}

type HaravanListProps = DeskSkinProps

/** The list page of one kind: its title and buttons, the tabs and the search, and the table or the words for none. */
export const HaravanList = (props: HaravanListProps): ReactElement => {
    const t = haravanSay(props.props.desk)
    const { kind } = props.props
    const [tabId, setTabId] = useState("")
    const [typed, setTyped] = useState("")
    const [presses, setPresses] = useState(0)
    // the clock is read once for the page, so "today" does not move under the reader
    const [now, setNow] = useState(() => Date.now())
    const soon = (): void => setPresses((count) => count + 1)
    const page = PAGES[kind.id] ?? ORDERS_PAGE
    const current = page.tabs.includes(tabId) ? tabId : (page.tabs[0] ?? "")
    const rows = shownOf(props, current, typed)
    const emptyWords = kind.rows.length === 0 ? kind.empty : t("noMatch")
    return (
        <HaravanScreen
            say={t}
            shop={props.props.desk.organization}
            logo={haravanLogo(props.props.desk)}
            current={kind.id}
            waiting={haravanWaiting(props.props.desk)}
            onOpen={props.on.openKind}
            body={
                <Fragment reason="external: the simulated vendor's app">
                    <div className={HARAVAN_UI.head}>
                        <h3>{t(page.title)}</h3>
                        <span className={HARAVAN_UI.grow} />
                        <HaravanButton label={t("export")} isDimmed onPress={soon} />
                        {page.make === "" ? null : (
                            <HaravanButton
                                label={t(page.make)}
                                look="primary"
                                glyph={<HaravanGlyph name="plus" size={16} />}
                                onPress={() => props.on.ask(page.action, {})}
                            />
                        )}
                    </div>
                    <div className={HARAVAN_UI.card}>
                        <HaravanListBars
                            t={t}
                            tabs={page.tabs}
                            current={current}
                            typed={typed}
                            onTab={(id) => {
                                setNow(Date.now())
                                setTabId(id)
                            }}
                            onType={setTyped}
                            onSoon={soon}
                        />
                        {kind.id === "customers" ? (
                            <span className={HARAVAN_UI.count}>{t("customerCount", { count: rows.length })}</span>
                        ) : null}
                        {rows.length === 0 ? (
                            <p className={HARAVAN_UI.empty}>{emptyWords}</p>
                        ) : (
                            <HaravanListRows list={props} rows={rows} t={t} now={now} />
                        )}
                        {presses === 0 ? null : (
                            <p key={presses} className={HARAVAN_UI.toast}>
                                {t("soon")}
                            </p>
                        )}
                    </div>
                </Fragment>
            }
        />
    )
}
