import { SapoPartsBadge, SapoPartsIconButton, SapoPartsButton, SapoPartsRow } from "@/components/leaves/SapoParts"
import { SAPO_UI, sapoMoney, sapoMoment } from "@/modules/config"
import { Fragment, Avatar } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskRow, DeskWords, SapoStateOrder, SapoStateCustomer, DeskJob } from "@/modules/types"
import { SapoGlyph } from "@/components/leaves/SapoGlyph"
import { badgesOf } from "@/components/branches/SapoScreen"

type SapoRecordFactsProps = { readonly row: DeskRow }

/** A customer or a product: its name, its status and what is known of it. */
export const SapoRecordFacts = (props: SapoRecordFactsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={SAPO_UI.grey}>
            <b>{props.row.title}</b>
            <SapoPartsBadge tone={props.row.tone} label={props.row.status} />
        </div>
        <div className={SAPO_UI.section}>
            {props.row.facts.map((fact) => (
                <span key={fact.id} className={SAPO_UI.line}>
                    <span className={SAPO_UI.muted}>{fact.term}</span>
                    {fact.description}
                </span>
            ))}
        </div>
    </Fragment>
)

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

type SapoOrderHeadProps = {
    readonly order: SapoStateOrder
    /** The customer's record, which holds the phone. */
    readonly person: SapoStateCustomer | undefined
    readonly t: DeskWords
    readonly onSoon: () => void
}

/** The grey head of an order and the line of who bought. */
export const SapoOrderHead = (props: SapoOrderHeadProps): ReactElement => {
    const { order, person, t, onSoon } = props
    const phone = person?.phone ?? ""
    const name = order.customer === null ? t("walkIn") : `${order.customer.last_name} ${order.customer.first_name}`
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.grey}>
                <span className={SAPO_UI.row1}>
                    <b>{order.name}</b>
                    <SapoPartsIconButton
                        label={t("copy")}
                        icon={<SapoGlyph name="copy" size={16} />}
                        onPress={() => void navigator.clipboard.writeText(order.name)}
                    />
                </span>
                <span className={SAPO_UI.muted}>{`${sapoMoment(order.created_on)} | ${t("greeting")}`}</span>
                <span className={SAPO_UI.row2}>
                    {badgesOf(order).map((badge) => (
                        <SapoPartsBadge key={badge.word} tone={badge.tone} label={t(badge.word)} />
                    ))}
                </span>
                <b className={SAPO_UI.big}>{sapoMoney(t, order.total_price)}</b>
            </div>
            <div className={SAPO_UI.section}>
                <span className={SAPO_UI.line}>
                    <Avatar name={name} isDecorative />
                    <span className={SAPO_UI.grow}>
                        <b>{name}</b>
                        <span className={SAPO_UI.muted}>{phone}</span>
                    </span>
                    <SapoPartsIconButton
                        label={t("message")}
                        icon={<SapoGlyph name="message" size={20} />}
                        isDimmed
                        onPress={onSoon}
                    />
                    <SapoPartsIconButton
                        label={t("call")}
                        icon={<SapoGlyph name="call" size={20} />}
                        isDimmed
                        onPress={onSoon}
                    />
                </span>
            </div>
        </Fragment>
    )
}

/** The acts of a record, by where they stand. */
interface SapoJobSplit {
    readonly main: DeskJob | undefined
    readonly second: DeskJob | undefined
    readonly rest: ReadonlyArray<DeskJob>
}

/** The one act the footer shows solid, the second it shows outlined, and the rest, which wait under the dots. */
export const splitJobs = (jobs: ReadonlyArray<DeskJob>): SapoJobSplit => {
    const first = (ids: ReadonlyArray<string>) => ids.flatMap((id) => jobs.filter((job) => job.id === id))[0]
    const main = first(["approve", "ship", "price", "payment"])
    const second = main?.id === "payment" ? undefined : first(["payment"])
    return { main, second, rest: jobs.filter((job) => job !== main && job !== second) }
}

/** The picture of each act in the list under the dots. */
const GLYPHS: Readonly<Record<string, "close" | "returns" | "truck" | "tag" | "done">> = {
    cancel: "close",
    refund: "returns",
    ship: "truck",
    payment: "tag",
    price: "tag",
}

type SapoRecordJobsProps = {
    readonly jobs: ReadonlyArray<DeskJob>
    readonly isMenuOpen: boolean
    readonly isPending: boolean
    readonly closeLabel: string
    readonly onClose: () => void
    readonly onPress: (job: DeskJob) => void
}

/** The two buttons of the foot, and the sheet of the other acts behind the dots. */
export const SapoRecordJobs = (props: SapoRecordJobsProps): ReactElement => {
    const { main, second, rest } = splitJobs(props.jobs)
    const button = (job: DeskJob, look: "solid" | "outline" | "danger"): ReactElement => (
        <SapoPartsButton
            key={job.id}
            label={job.label}
            look={look}
            isDisabled={props.isPending}
            onPress={() => props.onPress(job)}
        />
    )
    return (
        <Fragment reason="external: the simulated vendor's app">
            {main === undefined && second === undefined ? null : (
                <div className={SAPO_UI.foot}>
                    {second === undefined ? null : button(second, "outline")}
                    {main === undefined ? null : button(main, "solid")}
                </div>
            )}
            {!props.isMenuOpen || rest.length === 0 ? null : (
                <div className={SAPO_UI.dim}>
                    <dialog open className={SAPO_UI.sheet}>
                        {rest.map((job) => (
                            <SapoPartsRow
                                key={job.id}
                                icon={<SapoGlyph name={GLYPHS[job.id] ?? "done"} size={20} />}
                                label={job.label}
                                isDanger={job.isDanger}
                                onPress={() => props.onPress(job)}
                            />
                        ))}
                        <SapoPartsRow
                            icon={<SapoGlyph name="close" size={20} />}
                            label={props.closeLabel}
                            onPress={props.onClose}
                        />
                    </dialog>
                </div>
            )}
        </Fragment>
    )
}
