import { haravanMoney, haravanWhen, HaravanBadge, HaravanGlyph, HARAVAN_UI } from "@/components/branches/HaravanScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskWords, HaravanStateOrder } from "@/modules/types"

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
