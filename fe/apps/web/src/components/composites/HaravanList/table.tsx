import { haravanMoney, HaravanBadge, HARAVAN_UI } from "@/components/branches/HaravanScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskRow, DeskWords, HaravanStateOrder } from "@/modules/types"

const deliveryOf = (order: HaravanStateOrder): "none" | "sent" | "cancelled" => {
    if (order.cancelled_at !== null) return "cancelled"
    return order.fulfillment_status === "fulfilled" ? "sent" : "none"
}

const DELIVERY_TONES = { none: "warning", sent: "success", cancelled: "danger" } as const

const PAY_TONES: Readonly<Record<string, string>> = { pending: "info", paid: "success", refunded: "muted" }

/** One order as a row of the order table. */
type OrderRowProps = {
    readonly row: DeskRow
    readonly order: HaravanStateOrder
    readonly isNew: boolean
    readonly t: DeskWords
    readonly onOpen: () => void
}

/** The row of one order, which opens it. */
export const OrderRow = (props: OrderRowProps): ReactElement => {
    const { row, order, isNew, onOpen, t } = props
    const delivery = deliveryOf(order)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <button
                type="button"
                className={HARAVAN_UI.row}
                data-enter={isNew}
                data-off={delivery === "cancelled"}
                onClick={onOpen}
            >
                <span>
                    <b className={HARAVAN_UI.link}>{order.name}</b>
                </span>
                <span>{new Date(order.created_at).toTimeString().slice(0, 5)}</span>
                <span>{row.title}</span>
                <span>
                    <HaravanBadge
                        tone={PAY_TONES[order.financial_status] ?? "muted"}
                        label={t(`paymentBadge.${order.financial_status}`)}
                    />
                </span>
                <span>
                    <HaravanBadge tone={DELIVERY_TONES[delivery]} label={t(`deliveryBadge.${delivery}`)} />
                </span>
                <span>{haravanMoney(t, order.total_price)}</span>
                <span>{order.source_name === "pos" ? "POS" : "Website"}</span>
            </button>
        </Fragment>
    )
}
