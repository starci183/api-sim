import { haravanWhen, HARAVAN_UI } from "@/modules/config"
import { HaravanBadge } from "@/components/leaves/HaravanBadge"
import { HaravanButton } from "@/components/leaves/HaravanButton"
import { HaravanGlyph } from "@/components/leaves/HaravanGlyph"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HaravanRecordMenu } from "./component"
import type { DeskJob, DeskWords, HaravanStateOrder } from "@/modules/types"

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
    /** Those the menu lists only in a narrow frame, where one act stands at the foot. */
    readonly later: ReadonlyArray<DeskJob>
    readonly onJob: (job: DeskJob) => void
    readonly onBack: () => void
    readonly onSoon: () => void
}

/** The head of an order's page. */
export const HaravanRecordHead = (props: HaravanRecordHeadProps): ReactElement => {
    const { order, t } = props
    const [payTone, payWord] = paymentOf(order)
    const [sendTone, sendWord] = deliveryOf(order)
    const channel = order.source_name === "pos" ? "POS" : "Website"
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.pagehead}>
                <span className={HARAVAN_UI.back}>
                    <HaravanButton
                        label={t("back")}
                        glyph={<HaravanGlyph name="back" size={16} />}
                        onPress={props.onBack}
                    />
                </span>
                <span className={HARAVAN_UI.labels} data-part="code">
                    <span>{t("codeHead")}</span>
                    <b className={HARAVAN_UI.title}>{order.name}</b>
                </span>
                <span className={HARAVAN_UI.labels} data-part="state">
                    <span>{t("deliveryHead")}</span>
                    <HaravanBadge tone={sendTone} label={t(sendWord)} />
                </span>
                <span className={HARAVAN_UI.labels} data-part="state">
                    <span>{t("paymentHead")}</span>
                    <HaravanBadge tone={payTone} label={t(payWord)} />
                </span>
                <span className={HARAVAN_UI.grow} />
                <span className={HARAVAN_UI.wide}>
                    <HaravanButton label={t("apps")} isDimmed onPress={props.onSoon} />
                </span>
                <HaravanRecordMenu
                    t={t}
                    jobs={props.jobs}
                    later={props.later}
                    onJob={props.onJob}
                    onSoon={props.onSoon}
                />
                <span className={HARAVAN_UI.wide}>
                    <HaravanButton label={t("print")} isDimmed onPress={props.onSoon} />
                </span>
                <span className={HARAVAN_UI.note}>
                    {`${haravanWhen(t, order.created_at, props.now)}, ${t("channelOf", { channel })}`}
                </span>
            </div>
        </Fragment>
    )
}
