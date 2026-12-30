import { HaravanButton } from "@/components/leaves/HaravanButton"
import { HaravanGlyph } from "@/components/leaves/HaravanGlyph"
import { HARAVAN_UI, haravanMoney, haravanWhen } from "@/modules/config"
import { Fragment, Avatar } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskWords, HaravanStateOrder, DeskRow, DeskSkinProps, HaravanStateData } from "@/modules/types"
import { HaravanBadge } from "@/components/leaves/HaravanBadge"

/** The tabs over the order table, each with what it keeps. */
export const HARAVAN_TABS = [
    { id: "allOrders", keeps: (_order: HaravanStateOrder): boolean => true },
    {
        id: "fresh",
        keeps: (order: HaravanStateOrder): boolean => order.confirmed_at === null && order.cancelled_at === null,
    },
    {
        id: "unsent",
        keeps: (order: HaravanStateOrder): boolean =>
            order.fulfillment_status !== "fulfilled" && order.cancelled_at === null,
    },
    {
        id: "unpaid",
        keeps: (order: HaravanStateOrder): boolean =>
            order.financial_status === "pending" && order.cancelled_at === null,
    },
] as const

/** What the two bars over a table are given. */
type HaravanListBarsProps = {
    readonly t: DeskWords
    /** The tabs on show; the first is the one that keeps all. */
    readonly tabs: ReadonlyArray<string>
    readonly current: string
    readonly typed: string
    readonly onTab: (id: string) => void
    readonly onType: (typed: string) => void
    readonly onSoon: () => void
}

/** The tabs of the list, the filter button and the search. */
export const HaravanListBars = (props: HaravanListBarsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={HARAVAN_UI.tabs}>
            {props.tabs.map((id) => (
                <button
                    key={id}
                    type="button"
                    className={HARAVAN_UI.tab}
                    aria-pressed={id === props.current}
                    onClick={() => props.onTab(id)}
                >
                    {props.t(id)}
                </button>
            ))}
            <button type="button" className={HARAVAN_UI.tab} data-off="true" onClick={props.onSoon}>
                {props.t("moreTabs")}
                <HaravanGlyph name="down" size={14} />
            </button>
        </div>
        <div className={HARAVAN_UI.filters}>
            <HaravanButton label={props.t("addFilter")} isDimmed onPress={props.onSoon} />
            <input
                className={HARAVAN_UI.field}
                value={props.typed}
                placeholder={props.t("search")}
                aria-label={props.t("search")}
                onChange={(event) => props.onType(event.target.value)}
            />
        </div>
    </Fragment>
)

const deliveryOf = (order: HaravanStateOrder): "none" | "sent" | "cancelled" => {
    if (order.cancelled_at !== null) return "cancelled"
    return order.fulfillment_status === "fulfilled" ? "sent" : "none"
}

const DELIVERY_TONES = { none: "warning", sent: "success", cancelled: "danger" } as const

const PAY_TONES: Readonly<Record<string, string>> = { pending: "info", paid: "success", refunded: "muted" }

/** One order as a row of the order table. */
type HaravanOrderRowProps = {
    readonly order: HaravanStateOrder
    readonly buyer: string
    readonly isNew: boolean
    readonly now: number
    readonly t: DeskWords
    readonly onOpen: () => void
}

/** The row of one order, which opens it; a cancelled one is red and struck through. */
export const HaravanOrderRow = (props: HaravanOrderRowProps): ReactElement => {
    const { order, t } = props
    const delivery = deliveryOf(order)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <button
                type="button"
                className={HARAVAN_UI.row}
                data-enter={props.isNew}
                data-off={delivery === "cancelled"}
                onClick={props.onOpen}
            >
                <span>
                    <b className={HARAVAN_UI.link}>{order.name}</b>
                    {order.confirmed_at === null ? null : <HaravanGlyph name="done" size={14} />}
                </span>
                <span>{haravanWhen(t, order.created_at, props.now)}</span>
                <span>{props.buyer}</span>
                <span>
                    <HaravanBadge
                        tone={PAY_TONES[order.financial_status] ?? "muted"}
                        label={t(`paymentBadge.${order.financial_status}`)}
                    />
                </span>
                <span>
                    <HaravanBadge tone={DELIVERY_TONES[delivery]} label={t(`deliveryBadge.${delivery}`)} />
                </span>
                <span data-strike={delivery === "cancelled"}>{haravanMoney(t, order.total_price)}</span>
                <span data-strike={delivery === "cancelled"}>{order.source_name === "pos" ? "POS" : "Website"}</span>
            </button>
        </Fragment>
    )
}

const HEADS: Readonly<Record<string, ReadonlyArray<string>>> = {
    orders: ["code", "time", "buyer", "payment", "delivery", "amount", "channel"],
    customers: ["buyer", "phone", "email", "orders", "spent"],
    products: ["productList", "stock", "price"],
}

type CustomerProps = {
    readonly row: DeskRow
    readonly state: HaravanStateData | null
    readonly t: DeskWords
}

const Customer = (props: CustomerProps): ReactElement => {
    const person = props.state?.customers.find((each) => String(each.id) === props.row.id)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <span className={HARAVAN_UI.avatarCell}>
                <Avatar name={props.row.title} isDecorative />
                <b className={HARAVAN_UI.link}>{props.row.title}</b>
            </span>
            <span>{person?.phone}</span>
            <span>{person?.email}</span>
            <span>{person?.orders_count}</span>
            <span>{haravanMoney(props.t, person?.total_spent ?? 0)}</span>
        </Fragment>
    )
}

/** What the table of one kind is given. */
type HaravanListRowsProps = {
    readonly list: DeskSkinProps
    readonly rows: ReadonlyArray<DeskRow>
    readonly t: DeskWords
    readonly now: number
}

/** The head of the table and one row a record, each kind with its own columns. */
export const HaravanListRows = (props: HaravanListRowsProps): ReactElement => {
    const { list, t } = props
    const { kind } = list.props
    const state = list.props.desk.state?.vendor === "haravan" ? list.props.desk.state.data : null
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.grid} data-kind={kind.id}>
                <div className={HARAVAN_UI.heads}>
                    {(HEADS[kind.id] ?? []).map((head) => (
                        <span key={head}>{t(head)}</span>
                    ))}
                </div>
                {props.rows.map((row) => {
                    const order =
                        kind.id === "orders" ? state?.orders.find((each) => String(each.id) === row.id) : undefined
                    const isNew = list.props.newRowIds.includes(row.id)
                    const open = (): void => list.on.openRow(row.id)
                    if (order !== undefined) {
                        return (
                            <HaravanOrderRow
                                key={row.id}
                                order={order}
                                buyer={row.title}
                                isNew={isNew}
                                now={props.now}
                                t={t}
                                onOpen={open}
                            />
                        )
                    }
                    return (
                        <button type="button" key={row.id} className={HARAVAN_UI.row} data-enter={isNew} onClick={open}>
                            {kind.id === "customers" ? (
                                <Customer row={row} state={state} t={t} />
                            ) : (
                                <>
                                    <b className={HARAVAN_UI.link}>{row.title}</b>
                                    <span>{row.status}</span>
                                    <span>{row.detail}</span>
                                </>
                            )}
                        </button>
                    )
                })}
            </div>
        </Fragment>
    )
}
