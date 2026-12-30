import { sapoMoment, sapoMoney, SapoBadge, SapoGlyph, SAPO_UI, badgesOf } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskRow, DeskWords, SapoStateOrder } from "@/modules/types"

type SapoListOrderProps = {
    readonly order: SapoStateOrder
    readonly t: DeskWords
    readonly isNew: boolean
    readonly onOpen: () => void
}

/** An order in the list: source and code, who and when, the badges. */
export const SapoListOrder = (props: SapoListOrderProps): ReactElement => {
    const { order, t, isNew, onOpen } = props
    const isCounter = order.source_name === "pos"
    const person = order.customer === null ? "---" : `${order.customer.last_name} ${order.customer.first_name}`
    return (
        <Fragment reason="external: the simulated vendor's app">
            <button type="button" className={SAPO_UI.item} data-enter={isNew} data-look="order" onClick={onOpen}>
                <span className={SAPO_UI.row1}>
                    <SapoGlyph name={isCounter ? "counter" : "web"} tone={isCounter ? "blue" : "orange"} size={16} />
                    <b className={SAPO_UI.grow}>{order.name}</b>
                    <b>{sapoMoney(t, order.total_price)}</b>
                </span>
                <span className={SAPO_UI.row2}>
                    <span className={SAPO_UI.grow}>{person}</span>
                    <span className={SAPO_UI.muted}>{sapoMoment(order.created_on)}</span>
                </span>
                <span className={SAPO_UI.row2}>
                    {badgesOf(order).map((badge) => (
                        <SapoBadge key={badge.word} tone={badge.tone} label={t(badge.word)} />
                    ))}
                </span>
            </button>
        </Fragment>
    )
}

type SapoListPlainProps = { readonly row: DeskRow; readonly isNew: boolean; readonly onOpen: () => void }

/** A customer or a product in the list. */
export const SapoListPlain = (props: SapoListPlainProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button type="button" className={SAPO_UI.item} data-enter={props.isNew} onClick={props.onOpen}>
            <span className={SAPO_UI.grow}>
                <b>{props.row.title}</b>
                <span className={SAPO_UI.muted}>{props.row.detail}</span>
            </span>
            <SapoBadge tone={props.row.tone} label={props.row.status} />
        </button>
    </Fragment>
)
