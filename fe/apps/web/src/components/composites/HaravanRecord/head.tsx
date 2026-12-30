import { haravanWhen, HaravanBadge, HaravanButton, HaravanGlyph, HARAVAN_UI } from "@/components/branches/HaravanScreen"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskJob, DeskWords, HaravanStateOrder } from "@/modules/types"

/** The acts of the menu that are not played. */
const SHUT = ["reorder", "copy", "edit", "archive"] as const

const paymentOf = (order: HaravanStateOrder): readonly [string, string] => {
    if (order.financial_status === "paid") return ["success", "paymentDone"]
    return order.financial_status === "refunded" ? ["muted", "paymentBack"] : ["info", "paymentWaiting"]
}

const deliveryOf = (order: HaravanStateOrder): readonly [string, string] => {
    if (order.cancelled_at !== null) return ["danger", "deliveryBadge.cancelled"]
    return order.fulfillment_status === "fulfilled"
        ? ["success", "deliveryBadge.sent"]
        : ["warning", "deliveryBadge.none"]
}

/** The head of one order: its code and states, when and where it was made, and what else can be done. */
type HaravanRecordHeadProps = {
    readonly order: HaravanStateOrder
    readonly t: DeskWords
    readonly now: number
    /** Those the menu lists: giving money back and cancelling. */
    readonly jobs: ReadonlyArray<DeskJob>
    readonly onJob: (job: DeskJob) => void
    readonly onBack: () => void
    readonly onSoon: () => void
}

/** The head of an order's page. */
export const HaravanRecordHead = (props: HaravanRecordHeadProps): ReactElement => {
    const { order, t } = props
    const [isOpen, setIsOpen] = useState(false)
    const [payTone, payWord] = paymentOf(order)
    const [sendTone, sendWord] = deliveryOf(order)
    const channel = order.source_name === "pos" ? "POS" : "Website"
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.pagehead}>
                <HaravanButton
                    label={t("back")}
                    glyph={<HaravanGlyph name="back" size={16} />}
                    onPress={props.onBack}
                />
                <span className={HARAVAN_UI.labels}>
                    <span>{t("codeHead")}</span>
                    <b className={HARAVAN_UI.title}>{order.name}</b>
                </span>
                <span className={HARAVAN_UI.labels}>
                    <span>{t("deliveryHead")}</span>
                    <HaravanBadge tone={sendTone} label={t(sendWord)} />
                </span>
                <span className={HARAVAN_UI.labels}>
                    <span>{t("paymentHead")}</span>
                    <HaravanBadge tone={payTone} label={t(payWord)} />
                </span>
                <span className={HARAVAN_UI.grow} />
                <HaravanButton label={t("apps")} isDimmed onPress={props.onSoon} />
                <span className={HARAVAN_UI.menuBox}>
                    <HaravanButton
                        label={t("acts")}
                        glyph={<HaravanGlyph name="down" size={14} />}
                        onPress={() => setIsOpen(!isOpen)}
                    />
                    {isOpen ? (
                        <span className={HARAVAN_UI.list}>
                            {SHUT.map((word) => (
                                <button
                                    key={word}
                                    type="button"
                                    className={HARAVAN_UI.entry}
                                    data-off="true"
                                    onClick={props.onSoon}
                                >
                                    {t(word)}
                                </button>
                            ))}
                            {props.jobs.map((job) => (
                                <button
                                    key={job.id}
                                    type="button"
                                    className={HARAVAN_UI.entry}
                                    data-danger={job.isDanger}
                                    onClick={() => {
                                        setIsOpen(false)
                                        props.onJob(job)
                                    }}
                                >
                                    {job.label}
                                </button>
                            ))}
                        </span>
                    ) : null}
                </span>
                <HaravanButton label={t("print")} isDimmed onPress={props.onSoon} />
                <span className={HARAVAN_UI.note}>
                    {`${haravanWhen(t, order.created_at, props.now)}, ${t("channelOf", { channel })}`}
                </span>
            </div>
        </Fragment>
    )
}
