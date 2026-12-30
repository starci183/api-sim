import { haravanMoney, haravanWhen, HARAVAN_UI } from "@/modules/config"
import { HaravanBadge } from "@/components/leaves/HaravanBadge"
import { HaravanButton } from "@/components/leaves/HaravanButton"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { DeskWords, HaravanStateData, HaravanStateOrder } from "@/modules/types"

/** What every card of the left column is given. */
type HaravanRecordCardProps = {
    readonly order: HaravanStateOrder
    readonly t: DeskWords
    /** The button of the act the card is for; null when the order does not allow it. */
    readonly act: ReactNode
}

/** How many of each form stand in the warehouse, by its code. */
type HaravanCardsGoodsProps = HaravanRecordCardProps & { readonly state: HaravanStateData | null }

/** The goods of the order, with the act of sending them. */
export const HaravanCardsGoods = (props: HaravanCardsGoodsProps): ReactElement => {
    const { order, t } = props
    const isSent = order.fulfillment_status === "fulfilled"
    const stock = new Map(
        (props.state?.products ?? [])
            .flatMap((product) => product.variants)
            .map((variant) => [variant.sku, variant.inventory_quantity] as const),
    )
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.card}>
                <span>
                    <HaravanBadge
                        tone={isSent ? "success" : "warning"}
                        label={t(isSent ? "deliveryBadge.sent" : "deliveryBadge.none")}
                    />
                </span>
                <span className={HARAVAN_UI.columnsHead}>
                    <span className={HARAVAN_UI.grow} />
                    <span>{t("lineCount")}</span>
                    <span>{t("price")}</span>
                    <span>{t("lineSum")}</span>
                </span>
                {order.line_items.map((line) => (
                    <span key={line.sku} className={HARAVAN_UI.line}>
                        <span className={HARAVAN_UI.grow}>
                            <span className={HARAVAN_UI.link}>{line.title}</span>
                            <span className={HARAVAN_UI.muted}>{line.variant_title}</span>
                            <span className={HARAVAN_UI.muted}>{t("sku", { sku: line.sku })}</span>
                            <span className={HARAVAN_UI.muted}>{t("onHand", { count: stock.get(line.sku) ?? 0 })}</span>
                        </span>
                        <span>{line.quantity}</span>
                        <span>{haravanMoney(t, line.price)}</span>
                        <span>{haravanMoney(t, line.price * line.quantity)}</span>
                    </span>
                ))}
                <span className={HARAVAN_UI.footer}>{props.act}</span>
            </div>
        </Fragment>
    )
}

/** What the money card is given. */
type HaravanCardsMoneyProps = {
    readonly order: HaravanStateOrder
    readonly t: DeskWords
    /** The button that takes the money; null when the order does not allow it. */
    readonly act: ReactNode
}

/** The money of the order, its note, and the act of taking the money. */
export const HaravanCardsMoney = (props: HaravanCardsMoneyProps): ReactElement => {
    const { order, t } = props
    const goods = order.line_items.reduce((sum, line) => sum + line.price * line.quantity, 0)
    const shipping = order.shipping_lines.reduce((sum, line) => sum + line.price, 0)
    const count = order.line_items.reduce((sum, line) => sum + line.quantity, 0)
    const isPaid = order.financial_status === "paid"
    const isBack = order.financial_status === "refunded"
    const rows = [
        ["itemCount", String(count)],
        ["goodsSum", haravanMoney(t, goods)],
        ["discount", haravanMoney(t, 0)],
        ["shipping", haravanMoney(t, shipping)],
        ["tax", haravanMoney(t, 0)],
        ["orderTotal", haravanMoney(t, order.total_price)],
        ["paidSum", haravanMoney(t, isPaid || isBack ? order.total_price : 0)],
        ["refundedSum", haravanMoney(t, isBack ? order.total_price : 0)],
    ] as const
    const [tone, word] = isPaid ? (["success", "paymentDone"] as const) : (["info", "paymentWaiting"] as const)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.card}>
                <span>
                    <HaravanBadge tone={isBack ? "muted" : tone} label={t(isBack ? "paymentBack" : word)} />
                </span>
                <div className={HARAVAN_UI.columns}>
                    <label className={HARAVAN_UI.stack}>
                        <b>{t("orderNote")}</b>
                        <input
                            className={HARAVAN_UI.field}
                            defaultValue={order.note ?? ""}
                            placeholder={t("orderNoteHint")}
                            readOnly
                        />
                    </label>
                    <span className={HARAVAN_UI.rows}>
                        {rows.map(([id, value]) => (
                            <span key={id} className={HARAVAN_UI.total} data-strong={id === "orderTotal"}>
                                <span>{t(id)}</span>
                                <span>{value}</span>
                            </span>
                        ))}
                    </span>
                </div>
                <span className={HARAVAN_UI.footer}>{props.act}</span>
            </div>
        </Fragment>
    )
}

/** What happened to the order, newest first. */
type HaravanCardsHistoryProps = { readonly order: HaravanStateOrder; readonly t: DeskWords; readonly now: number }

/** The history of an order, from the moments it keeps. */
export const HaravanCardsHistory = (props: HaravanCardsHistoryProps): ReactElement => {
    const { order, t } = props
    const events = [
        ["eventCancelled", order.cancelled_at],
        ["eventConfirmed", order.confirmed_at],
        ["eventCreated", order.created_at],
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.card}>
                <b>{t("history")}</b>
                {events.map(([word, at]) =>
                    at === null ? null : (
                        <span key={word} className={HARAVAN_UI.line}>
                            <span className={HARAVAN_UI.grow}>{t(word)}</span>
                            <span className={HARAVAN_UI.muted}>{haravanWhen(t, at, props.now)}</span>
                        </span>
                    ),
                )}
            </div>
        </Fragment>
    )
}

/** An act button of a card, or nothing. */
type HaravanCardsActProps = {
    readonly label: string
    readonly isDisabled: boolean
    readonly onPress: () => void
}

/** The one filled button of a card; on a narrow frame the acts stand in the bar at the foot instead. */
export const HaravanCardsAct = (props: HaravanCardsActProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={HARAVAN_UI.cardjob}>
            <HaravanButton look="primary" label={props.label} isDisabled={props.isDisabled} onPress={props.onPress} />
        </span>
    </Fragment>
)

export { HaravanCardsSide } from "./component"
