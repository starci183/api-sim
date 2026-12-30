import { haravanMoney, HARAVAN_UI } from "@/modules/config"
import { HaravanButton } from "@/components/leaves/HaravanButton"
import { HaravanGlyph } from "@/components/leaves/HaravanGlyph"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { DeskWords, HaravanStateData, HaravanStateOrder } from "@/modules/types"

/** The right column of an order: verifying, the buyer, the delivery, who made it and its tags. */
type HaravanCardsSideProps = {
    readonly order: HaravanStateOrder
    readonly state: HaravanStateData | null
    readonly buyer: string
    readonly t: DeskWords
    /** The button that verifies; null when done. */
    readonly act: ReactNode
    readonly onSoon: () => void
}

/** The cards at the right of an order. */
export const HaravanCardsSide = (props: HaravanCardsSideProps): ReactElement => {
    const { order, t } = props
    const person = props.state?.customers.find((each) => each.id === order.customer?.id)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.side}>
                <div className={HARAVAN_UI.card}>
                    <b>{t("confirmNow")}</b>
                    {order.confirmed_at === null ? (
                        <>
                            <span className={HARAVAN_UI.muted}>{t("confirmHint")}</span>
                            {props.act}
                        </>
                    ) : (
                        <span className={HARAVAN_UI.check}>
                            <HaravanGlyph name="done" />
                            {t("confirmed")}
                        </span>
                    )}
                </div>
                <div className={HARAVAN_UI.card}>
                    <b>{t("buyerInfo")}</b>
                    <span className={HARAVAN_UI.link}>{props.buyer}</span>
                    <span>{t("buyerPlaced", { count: person?.orders_count ?? 0 })}</span>
                    <span>{`${t("revenue")}: ${haravanMoney(t, person?.total_spent ?? 0)}`}</span>
                </div>
                <div className={HARAVAN_UI.card}>
                    <b>{t("deliveryInfo")}</b>
                    <span>{props.buyer}</span>
                    <span className={HARAVAN_UI.muted}>{order.customer?.phone}</span>
                </div>
                <div className={HARAVAN_UI.card}>
                    <b>{t("staff")}</b>
                    <span>{t("owner")}</span>
                    <b>{t("saleWarehouse")}</b>
                    <span>{t("place")}</span>
                </div>
                <div className={HARAVAN_UI.card}>
                    <b>{t("tags")}</b>
                    <input
                        className={HARAVAN_UI.field}
                        placeholder={t("tagsHint")}
                        aria-label={t("tags")}
                        readOnly
                        onClick={props.onSoon}
                    />
                    <HaravanButton label={t("save")} isDimmed onPress={props.onSoon} />
                </div>
            </div>
        </Fragment>
    )
}
