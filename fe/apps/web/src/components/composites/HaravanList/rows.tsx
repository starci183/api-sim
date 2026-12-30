import { haravanMoney, HARAVAN_UI } from "@/components/branches/HaravanScreen"
import { Avatar, Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskRow, DeskSkinProps, DeskWords, HaravanStateData } from "@/modules/types"
import { HaravanOrderRow } from "./table"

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
