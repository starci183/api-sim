import {
    haravanSay,
    HaravanBadge,
    HaravanButton,
    HaravanScreen,
    HARAVAN_UI,
    haravanLogo,
} from "@/components/branches/HaravanScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { OrderRow } from "./table"

const ORDER_HEADS = ["code", "date", "buyer", "payment", "delivery", "amount", "channel"] as const

const Rows = ({ props, on }: DeskSkinProps): ReactElement => {
    const t = haravanSay(props.desk)
    const state = props.desk.state?.vendor === "haravan" ? props.desk.state.data : null
    const isOrders = props.kind.id === "orders"
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.grid} data-kind={props.kind.id}>
                {isOrders ? (
                    <div className={HARAVAN_UI.heads}>
                        {ORDER_HEADS.map((head) => (
                            <span key={head}>{head === "date" ? t("time") : t(head)}</span>
                        ))}
                    </div>
                ) : null}

                {props.kind.rows.map((row) => {
                    const order = isOrders ? state?.orders.find((each) => String(each.id) === row.id) : undefined
                    const isNew = props.newRowIds.includes(row.id)
                    if (order !== undefined) {
                        return (
                            <OrderRow
                                key={row.id}
                                row={row}
                                order={order}
                                isNew={isNew}
                                onOpen={() => on.openRow(row.id)}
                                t={t}
                            />
                        )
                    }
                    return (
                        <button
                            type="button"
                            key={row.id}
                            className={HARAVAN_UI.row}
                            data-enter={isNew}
                            onClick={() => on.openRow(row.id)}
                        >
                            <span>
                                <b className={HARAVAN_UI.link}>{row.title}</b>
                            </span>
                            <span>{row.detail}</span>
                            <span>
                                <HaravanBadge tone={row.tone} label={row.status} />
                            </span>
                        </button>
                    )
                })}
            </div>
        </Fragment>
    )
}

type HaravanListProps = DeskSkinProps

/** The list page of one kind: its title, how to make one, and the table or the words for none. */
export const HaravanList = (props: HaravanListProps): ReactElement => {
    const t = haravanSay(props.props.desk)
    const { kind } = props.props
    const title = { orders: t("list"), customers: t("customers") }[kind.id] ?? kind.label
    return (
        <HaravanScreen
            say={t}
            shop={props.props.desk.organization}
            logo={haravanLogo(props.props.desk)}
            current={kind.id}
            onOpen={props.on.openKind}
            body={
                <Fragment reason="external: the simulated vendor's app">
                    <div className={HARAVAN_UI.head}>
                        <h3>{title}</h3>
                        <span className={HARAVAN_UI.grow} />
                        {kind.id === "orders" ? (
                            <>
                                <HaravanButton
                                    label={t("counter")}
                                    onPress={() => props.on.ask("haravan.pos-sale", {})}
                                />
                                <HaravanButton
                                    label={t("newOrder")}
                                    look="primary"
                                    onPress={() => props.on.ask("haravan.web-order", {})}
                                />
                            </>
                        ) : null}
                        {kind.id === "customers" ? (
                            <HaravanButton
                                label={t("newCustomer")}
                                look="primary"
                                onPress={() => props.on.ask("haravan.customer", {})}
                            />
                        ) : null}
                    </div>
                    <div className={HARAVAN_UI.card}>
                        {kind.rows.length === 0 ? (
                            <p className={HARAVAN_UI.empty}>{kind.empty}</p>
                        ) : (
                            <Rows {...props} />
                        )}
                    </div>
                </Fragment>
            }
        />
    )
}
