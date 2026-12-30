import { sapoMoney, sapoSay, SapoBadge, SapoButton, SapoScreen, SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskJob, DeskSkinProps, DeskWords, SapoStateOrder } from "@/modules/types"

type LinesProps = { readonly order: SapoStateOrder; readonly t: DeskWords }

const Lines = ({ order, t }: LinesProps): ReactElement => {
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.section}>
                <span className={SAPO_UI.line}>
                    <span className={SAPO_UI.muted}>{t("branch")}</span>
                    {t("mainBranch")}
                </span>
                {order.line_items.map((line) => (
                    <span key={line.sku} className={SAPO_UI.line}>
                        <span className={SAPO_UI.muted}>{`x${line.quantity}`}</span>
                        <span className={SAPO_UI.grow}>
                            <b>{`${line.title} - ${line.variant_title}`}</b>
                            <span className={SAPO_UI.muted}>{line.sku}</span>
                        </span>
                        <b>{sapoMoney(t, Number(line.price) * line.quantity)}</b>
                    </span>
                ))}
                {order.shipping_lines.map((shipping) => (
                    <span key={shipping.price} className={SAPO_UI.line}>
                        {t("shipping")}
                        <b>{sapoMoney(t, shipping.price)}</b>
                    </span>
                ))}
                <span className={SAPO_UI.line}>
                    {t("paid")}
                    <b>{sapoMoney(t, order.financial_status === "paid" ? order.total_price : 0)}</b>
                </span>
            </div>
        </Fragment>
    )
}

type SapoRecordProps = DeskSkinProps

/** A job that takes away is red, taking the money is the quieter of the two. */
const lookOf = (job: DeskJob): "solid" | "outline" | "danger" => {
    if (job.isDanger) return "danger"
    return job.id === "payment" ? "outline" : "solid"
}

/** One record: an order as the app shows it, or the facts of a customer or a product, with what can be done now. */
export const SapoRecord = (props: SapoRecordProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const { row } = props.props
    if (row === null) return <SapoScreen title="" body={null} />
    const state = props.props.desk.state?.vendor === "sapo" ? props.props.desk.state.data : null
    const order =
        props.props.kind.id === "orders" ? state?.orders.find((each) => String(each.id) === row.id) : undefined
    const foot =
        row.jobs.length === 0 ? null : (
            <Fragment reason="external: the simulated vendor's app">
                <div className={SAPO_UI.foot}>
                    {row.jobs.map((job) => (
                        <SapoButton
                            key={job.id}
                            label={job.label}
                            look={lookOf(job)}
                            isDisabled={props.props.isPending}
                            onPress={() => props.on.press(row.id, job)}
                        />
                    ))}
                </div>
            </Fragment>
        )
    return (
        <Fragment reason="external: the simulated vendor's app">
            <SapoScreen
                title={order === undefined ? props.props.kind.label : t("record")}
                left={<SapoButton label={t("close")} look="outline" onPress={props.on.back} />}
                foot={foot}
                body={
                    <>
                        <div className={SAPO_UI.head}>
                            <b>{order === undefined ? row.title : order.name}</b>
                            <SapoBadge tone={row.tone} label={row.status} />
                            <b className={SAPO_UI.big}>
                                {order === undefined ? row.detail : sapoMoney(t, order.total_price)}
                            </b>
                        </div>
                        <div className={SAPO_UI.section}>
                            <span className={SAPO_UI.line}>
                                <b className={SAPO_UI.grow}>{row.title}</b>
                            </span>
                        </div>
                        {order === undefined ? (
                            <div className={SAPO_UI.section}>
                                {row.facts.map((fact) => (
                                    <span key={fact.id} className={SAPO_UI.line}>
                                        <span className={SAPO_UI.muted}>{fact.term}</span>
                                        {fact.description}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <Lines order={order} t={t} />
                        )}
                        {props.props.failed === null ? null : (
                            <p className={SAPO_UI.toast}>{props.props.failed.label}</p>
                        )}
                    </>
                }
            />
        </Fragment>
    )
}
