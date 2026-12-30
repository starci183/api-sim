import {
    haravanLogo,
    haravanMoney,
    haravanSay,
    HaravanBadge,
    HaravanButton,
    HaravanScreen,
    HARAVAN_UI,
} from "@/components/branches/HaravanScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps, DeskWords, HaravanStateOrder } from "@/modules/types"

type LinesProps = { readonly order: HaravanStateOrder; readonly t: DeskWords }

const Lines = ({ order, t }: LinesProps): ReactElement => {
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.card}>
                {order.line_items.map((line) => (
                    <span key={line.sku} className={HARAVAN_UI.line}>
                        <span className={HARAVAN_UI.grow}>
                            <span className={HARAVAN_UI.link}>{line.title}</span>
                            <span className={HARAVAN_UI.muted}>{`${line.variant_title} · ${line.sku}`}</span>
                        </span>
                        <span>{`${line.quantity} x ${haravanMoney(t, line.price)}`}</span>
                        <span>{haravanMoney(t, line.price * line.quantity)}</span>
                    </span>
                ))}
                {order.shipping_lines.map((shipping) => (
                    <span key={shipping.price} className={HARAVAN_UI.line}>
                        <span className={HARAVAN_UI.grow}>{t("shipping")}</span>
                        <span>{haravanMoney(t, shipping.price)}</span>
                    </span>
                ))}
                <span className={HARAVAN_UI.line}>
                    <b className={HARAVAN_UI.grow}>{t("total")}</b>
                    <b>{haravanMoney(t, order.total_price)}</b>
                </span>
            </div>
        </Fragment>
    )
}

type HaravanRecordProps = DeskSkinProps

/** One record with what can be done with it now. */
export const HaravanRecord = (props: HaravanRecordProps): ReactElement => {
    const t = haravanSay(props.props.desk)
    const { row } = props.props
    if (row === null) return <HaravanScreen say={t} shop="" logo="" current="" onOpen={props.on.openKind} body={null} />
    const state = props.props.desk.state?.vendor === "haravan" ? props.props.desk.state.data : null
    const order =
        props.props.kind.id === "orders" ? state?.orders.find((each) => String(each.id) === row.id) : undefined
    return (
        <HaravanScreen
            say={t}
            shop={props.props.desk.organization}
            logo={haravanLogo(props.props.desk)}
            current={props.props.kind.id}
            onOpen={props.on.openKind}
            body={
                <Fragment reason="external: the simulated vendor's app">
                    <div className={HARAVAN_UI.head}>
                        <HaravanButton label={t("back")} onPress={props.on.back} />
                        <h3>{order === undefined ? row.title : order.name}</h3>
                        <HaravanBadge tone={row.tone} label={row.status} />
                        <span className={HARAVAN_UI.grow} />
                        {row.jobs.length === 0 ? null : (
                            <span className={HARAVAN_UI.jobs}>
                                {row.jobs.map((job) => (
                                    <HaravanButton
                                        key={job.id}
                                        label={job.label}
                                        look={job.isDanger ? "danger" : "primary"}
                                        isDisabled={props.props.isPending}
                                        onPress={() => props.on.press(row.id, job)}
                                    />
                                ))}
                            </span>
                        )}
                    </div>
                    {props.props.failed === null ? null : (
                        <p className={HARAVAN_UI.toast}>{props.props.failed.label}</p>
                    )}
                    <div className={HARAVAN_UI.columns}>
                        {order === undefined ? <span /> : <Lines order={order} t={t} />}
                        <div className={HARAVAN_UI.side}>
                            <b>{order === undefined ? row.title : t("buyerInfo")}</b>
                            {order === undefined ? null : <span className={HARAVAN_UI.link}>{row.title}</span>}
                            {row.facts.map((fact) => (
                                <span key={fact.id}>{`${fact.term}: ${fact.description}`}</span>
                            ))}
                            {row.note === "" ? null : <span className={HARAVAN_UI.muted}>{row.note}</span>}
                        </div>
                    </div>
                </Fragment>
            }
        />
    )
}
