import type { SapoStateOrder, DeskWords, DeskRow } from "@/modules/types"
import { SapoGlyph } from "@/components/leaves/SapoGlyph"
import { SapoPartsIconButton, SapoPartsBadge } from "@/components/leaves/SapoParts"
import { SAPO_UI, sapoMoment, sapoMoney } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { badgesOf } from "@/components/branches/SapoScreen"

/** The text tabs over the order list, each with what it keeps. */
export const ORDER_TABS = [
    { id: "all", word: "all", keeps: (_order: SapoStateOrder): boolean => true },
    {
        id: "unsent",
        word: "tabUnsent",
        keeps: (order: SapoStateOrder): boolean => order.cancelled_on === null && order.fulfillment_status === null,
    },
    {
        id: "pickup",
        word: "toShip",
        keeps: (order: SapoStateOrder): boolean =>
            order.cancelled_on === null && order.confirmed && order.fulfillment_status === null,
    },
] as const

type SapoListSearchProps = {
    readonly t: DeskWords
    readonly typed: string
    readonly isOrders: boolean
    readonly onType: (typed: string) => void
    readonly onSoon: () => void
}

/** The search field over the rows, with the barcode reader, which is not played. */
export const SapoListSearch = (props: SapoListSearchProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <label className={SAPO_UI.search}>
            <SapoGlyph name="search" size={18} />
            <input
                value={props.typed}
                placeholder={props.t(props.isOrders ? "searchHint" : "searchRecords")}
                aria-label={props.t("searchRecords")}
                onChange={(event) => props.onType(event.target.value)}
            />
            <SapoPartsIconButton
                label={props.t("barcode")}
                icon={<SapoGlyph name="barcode" size={20} />}
                isDimmed
                onPress={props.onSoon}
            />
        </label>
    </Fragment>
)

type SapoListTabsProps = {
    readonly t: DeskWords
    readonly current: string
    /** How many orders the tab and the search left. */
    readonly count: number
    readonly onTab: (id: string) => void
}

/** The text tabs over the order list and their count. */
export const SapoListTabs = (props: SapoListTabsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={SAPO_UI.segments} data-look="text">
            {ORDER_TABS.map((each) => (
                <button
                    key={each.id}
                    type="button"
                    aria-pressed={each.id === props.current}
                    onClick={() => props.onTab(each.id)}
                >
                    {props.t(each.word)}
                </button>
            ))}
        </span>
        <span className={SAPO_UI.count}>{props.t("count", { count: props.count })}</span>
    </Fragment>
)

type SapoListActsProps = { readonly t: DeskWords; readonly onTurn: () => void; readonly onSoon: () => void }

/** The two icons at the right of the bar: the order of the rows, and the filters, which are not played. */
export const SapoListActs = (props: SapoListActsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={SAPO_UI.side}>
            <SapoPartsIconButton label={props.t("sort")} icon={<SapoGlyph name="sort" />} onPress={props.onTurn} />
            <SapoPartsIconButton
                label={props.t("filter")}
                icon={<SapoGlyph name="filter" />}
                isDimmed
                onPress={props.onSoon}
            />
        </span>
    </Fragment>
)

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
                        <SapoPartsBadge key={badge.word} tone={badge.tone} label={t(badge.word)} />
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
            <SapoPartsBadge tone={props.row.tone} label={props.row.status} />
        </button>
    </Fragment>
)
