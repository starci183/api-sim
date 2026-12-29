import { sapoSay, SapoBadge, SapoButton, SapoScreen, SAPO_UI, SapoTabs } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskRow, DeskSkinProps } from "@/modules/types"

type ItemProps = { readonly row: DeskRow; readonly isNew: boolean; readonly onOpen: () => void }

const Item = ({ row, isNew, onOpen }: ItemProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button type="button" className={SAPO_UI.item} data-enter={isNew} onClick={onOpen}>
            <span className={SAPO_UI.grow}>
                <b>{row.title}</b>
                <span className={SAPO_UI.muted}>{row.detail}</span>
            </span>
            <SapoBadge tone={row.tone} label={row.status} />
        </button>
    </Fragment>
)

type SapoListProps = DeskSkinProps

/** The records of one kind, or the words for none, with the way to make one. */
export const SapoList = (props: SapoListProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const { kind } = props.props
    const make = { orders: "sapo.web-order", customers: "sapo.customer" }[kind.id]
    return (
        <Fragment reason="external: the simulated vendor's app">
            <SapoScreen
                title={kind.label}
                left={<SapoButton label={t("back")} look="outline" onPress={() => props.on.go("overview")} />}
                foot={
                    <SapoTabs
                        say={t}
                        current={kind.id === "products" ? "products" : "orders"}
                        onOpen={(id) => (id === "home" ? props.on.go("overview") : props.on.openKind(id))}
                    />
                }
                body={
                    <>
                        <div className={SAPO_UI.pills}>
                            <SapoButton
                                label={t("ordersTab")}
                                look={kind.id === "orders" ? "solid" : "outline"}
                                onPress={() => props.on.openKind("orders")}
                            />
                            <SapoButton
                                label={t("customer")}
                                look={kind.id === "customers" ? "solid" : "outline"}
                                onPress={() => props.on.openKind("customers")}
                            />
                            <SapoButton
                                label={t("products")}
                                look={kind.id === "products" ? "solid" : "outline"}
                                onPress={() => props.on.openKind("products")}
                            />
                        </div>
                        {kind.rows.length === 0 ? <p className={SAPO_UI.section}>{kind.empty}</p> : null}
                        {kind.rows.map((row) => (
                            <Item
                                key={row.id}
                                row={row}
                                isNew={props.props.newRowIds.includes(row.id)}
                                onOpen={() => props.on.openRow(row.id)}
                            />
                        ))}
                        {make === undefined ? null : (
                            <div className={SAPO_UI.section}>
                                <SapoButton
                                    label={t(kind.id === "orders" ? "newOrder" : "newCustomer")}
                                    onPress={() => props.on.ask(make, {})}
                                />
                            </div>
                        )}
                    </>
                }
            />
        </Fragment>
    )
}
