import { sapoMoney, SAPO_UI, SapoGlyph } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskWords, SapoStateOrder } from "@/modules/types"

type SapoOrderBodyProps = { readonly order: SapoStateOrder; readonly t: DeskWords }

/** What of the order has left the shop and what has not, and from which branch. */
const Goods = ({ order, t }: SapoOrderBodyProps): ReactElement => {
    const count = order.line_items.reduce((sum, line) => sum + line.quantity, 0)
    const isSent = order.fulfillment_status !== null
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.section}>
                <span className={SAPO_UI.status} data-done={isSent ? "true" : undefined}>
                    {isSent ? <SapoGlyph name="done" size={20} /> : <span className={SAPO_UI.ring} />}
                    <b>{t(isSent ? "goodsGiven" : "goodsOpen", { count })}</b>
                </span>
                <span className={SAPO_UI.line}>
                    <span className={SAPO_UI.muted}>{t("branch")}</span>
                    {t("mainBranch")}
                </span>
                {order.line_items.map((line) => (
                    <span key={line.sku} className={SAPO_UI.line}>
                        <span className={SAPO_UI.thumb}>
                            <SapoGlyph name="box" size={24} tile={48} tone="pale" />
                            <span className={SAPO_UI.qty}>{`x${line.quantity}`}</span>
                        </span>
                        <span className={SAPO_UI.grow}>
                            <b>{`${line.title} - ${line.variant_title}`}</b>
                            <span className={SAPO_UI.muted}>{t("sku", { sku: line.sku })}</span>
                            <span className={SAPO_UI.muted}>{sapoMoney(t, line.price)}</span>
                        </span>
                        <b>{sapoMoney(t, Number(line.price) * line.quantity)}</b>
                    </span>
                ))}
            </div>
        </Fragment>
    )
}

/** The money of the order: goods, shipping, the whole, what was paid and what is left. */
const Money = ({ order, t }: SapoOrderBodyProps): ReactElement => {
    const count = order.line_items.reduce((sum, line) => sum + line.quantity, 0)
    const goods = order.line_items.reduce((sum, line) => sum + Number(line.price) * line.quantity, 0)
    const paid = order.financial_status === "paid" ? Number(order.total_price) : 0
    const rows = [
        ["goods", t("goodsTotal", { count }), goods],
        ...order.shipping_lines.map((each) => [`shipping${each.price}`, t("shipping"), each.price] as const),
        ["grand", t("grand"), order.total_price],
        ["paid", t("paid"), paid],
        ["owed", t("owed"), order.financial_status === "pending" ? order.total_price : 0],
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.section}>
                <b>{t("paymentTitle")}</b>
                {rows.map(([id, term, value]) => (
                    <span key={id} className={SAPO_UI.line}>
                        {term}
                        <b>{sapoMoney(t, value)}</b>
                    </span>
                ))}
            </div>
        </Fragment>
    )
}

/** The goods and the money of one order. */
export const SapoOrderBody = (props: SapoOrderBodyProps): ReactElement => (
    <>
        <Goods {...props} />
        <Money {...props} />
    </>
)
