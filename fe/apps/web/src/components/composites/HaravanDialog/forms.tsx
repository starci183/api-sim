import { HARAVAN_UI } from "@/components/branches/HaravanScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskWords, HaravanStateOrder } from "@/modules/types"

/** What the fields of a dialog are given. */
type HaravanDialogShipProps = { readonly order: HaravanStateOrder | undefined; readonly t: DeskWords }

/** The fields of sending an order, as the admin shows them; what is typed stays in the window. */
export const HaravanDialogShip = (props: HaravanDialogShipProps): ReactElement => {
    const { t } = props
    const fields = [
        ["warehouse", t("place")],
        ["weight", "0.5"],
        ["method", t("road")],
        ["carrier", t("pickCarrier")],
        ["cod", "0"],
        ["tracking", t("auto")],
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            {props.order?.financial_status === "pending" ? (
                <span className={HARAVAN_UI.warn}>{t("unpaidWarning")}</span>
            ) : null}
            {fields.map(([word, value]) => (
                <label key={word} className={HARAVAN_UI.stack}>
                    {t(word)}
                    <input className={HARAVAN_UI.field} defaultValue={value} />
                </label>
            ))}
            <label className={HARAVAN_UI.check}>
                <input type="checkbox" defaultChecked />
                {t("notify")}
            </label>
        </Fragment>
    )
}

/** What the fields of cancelling are given. */
type HaravanDialogCancelProps = { readonly order: HaravanStateOrder | undefined; readonly t: DeskWords }

/** The fields of cancelling an order. */
export const HaravanDialogCancel = (props: HaravanDialogCancelProps): ReactElement => {
    const { t } = props
    const count = (props.order?.line_items ?? []).reduce((sum, line) => sum + line.quantity, 0)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <label className={HARAVAN_UI.stack}>
                {t("reason")}
                <select className={HARAVAN_UI.field}>
                    <option>{t("reasonOther")}</option>
                </select>
            </label>
            <label className={HARAVAN_UI.stack}>
                {t("reasonNote")}
                <input className={HARAVAN_UI.field} placeholder={t("reasonHint")} />
            </label>
            <label className={HARAVAN_UI.check}>
                <input type="checkbox" checked readOnly />
                {t("restockItems", { count })}
            </label>
            <label className={HARAVAN_UI.check}>
                <input type="checkbox" defaultChecked />
                {t("notify")}
            </label>
        </Fragment>
    )
}
