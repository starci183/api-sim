import { sapoMoney, SapoGlyph, SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskWords } from "@/modules/types"
import { SapoStepper } from "./stepper"

/** One form of a product as the counter offers it. */
export interface SapoPosVariant {
    readonly id: number
    readonly name: string
    readonly sku: string
    readonly price: string
    readonly inventory_quantity: number
}

type SapoPosCartProps = {
    readonly t: DeskWords
    readonly variants: ReadonlyArray<SapoPosVariant>
    readonly picked: SapoPosVariant | undefined
    readonly quantity: number
    /** Why the sale could not be made; empty when nothing failed. */
    readonly failed: string
    readonly onPick: (variantId: number) => void
    readonly onQuantity: (quantity: number) => void
}

/** The goods of the sale: which form, and how many. */
export const SapoPosCart = (props: SapoPosCartProps): ReactElement => {
    const { t, picked } = props
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.section}>
                <b>{t("product")}</b>
                <select
                    className={SAPO_UI.field}
                    aria-label={t("chooseProduct")}
                    value={picked?.id ?? ""}
                    onChange={(event) => props.onPick(Number(event.target.value))}
                >
                    {props.variants.map((each) => (
                        <option key={each.id} value={each.id}>
                            {each.name}
                        </option>
                    ))}
                </select>
                <span className={SAPO_UI.line}>
                    <SapoGlyph name="box" size={24} tile={48} tone="pale" />
                    <span className={SAPO_UI.grow}>
                        <b>{picked?.name}</b>
                        <span className={SAPO_UI.muted}>{t("sku", { sku: picked?.sku ?? "" })}</span>
                        <span>{sapoMoney(t, picked?.price ?? 0)}</span>
                    </span>
                </span>
                <span className={SAPO_UI.line}>
                    {t("quantity")}
                    <SapoStepper
                        quantity={props.quantity}
                        less={t("oneLess")}
                        more={t("oneMore")}
                        onSet={props.onQuantity}
                    />
                </span>
                {props.failed === "" ? null : <p className={SAPO_UI.toast}>{props.failed}</p>}
            </div>
        </Fragment>
    )
}

type SapoPosTotalsProps = { readonly t: DeskWords; readonly total: number; readonly quantity: number }

/** The customer and the money of the sale. */
export const SapoPosTotals = (props: SapoPosTotalsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={SAPO_UI.section}>
            <b>{props.t("customer")}</b>
            <span>{props.t("walkIn")}</span>
        </div>
        <div className={SAPO_UI.section}>
            <b>{props.t("paymentTitle")}</b>
            <span className={SAPO_UI.line}>
                {props.t("goodsTotal", { count: props.quantity })}
                <b>{sapoMoney(props.t, props.total)}</b>
            </span>
            <span className={SAPO_UI.line}>
                {props.t("discount")}
                <b>{sapoMoney(props.t, 0)}</b>
            </span>
            <span className={SAPO_UI.line}>
                {props.t("grand")}
                <b>{sapoMoney(props.t, props.total)}</b>
            </span>
        </div>
    </Fragment>
)
