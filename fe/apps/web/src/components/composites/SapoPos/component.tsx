import { SapoPartsIconButton, SapoPartsButton, SapoPartsToast } from "@/components/leaves/SapoParts"
import { SAPO_UI, sapoMoney } from "@/modules/config"
import { SapoGlyph } from "@/components/leaves/SapoGlyph"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SapoMoneyTake } from "@/components/leaves/SapoMoneyTake"
import { SapoScreen } from "@/components/branches/SapoScreen"
import type { DeskWords } from "@/modules/types"

interface SapoStepperProps {
    readonly quantity: number
    /** What the two buttons are called. */
    readonly less: string
    readonly more: string
    readonly onSet: (quantity: number) => void
}

/** How many, one less or one more. */
export const SapoStepper = (props: SapoStepperProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={SAPO_UI.stepper}>
            <SapoPartsIconButton
                label={props.less}
                icon={<SapoGlyph name="minus" size={16} />}
                onPress={() => props.onSet(Math.max(1, props.quantity - 1))}
            />
            <b>{props.quantity}</b>
            <SapoPartsIconButton
                label={props.more}
                icon={<SapoGlyph name="plus" size={16} />}
                onPress={() => props.onSet(props.quantity + 1)}
            />
        </span>
    </Fragment>
)

type SapoPosPayProps = {
    readonly t: DeskWords
    readonly back: ReactNode
    readonly total: number
    /** What the customer hands over. */
    readonly given: number
    readonly isPending: boolean
    readonly onGive: (given: number) => void
    readonly onFinish: () => void
}

/** The second step of the counter: what is handed over, and what goes back. */
export const SapoPosPay = (props: SapoPosPayProps): ReactElement => (
    <SapoScreen
        title={props.t("paymentTitle")}
        left={props.back}
        foot={
            <Fragment reason="external: the simulated vendor's app">
                <div className={SAPO_UI.foot}>
                    <span className={SAPO_UI.line}>
                        {props.t(props.given > props.total ? "change" : "owed")}
                        <b>{sapoMoney(props.t, props.given - props.total)}</b>
                    </span>
                    <SapoPartsButton label={props.t("finish")} isDisabled={props.isPending} onPress={props.onFinish} />
                </div>
            </Fragment>
        }
        body={<SapoMoneyTake say={props.t} total={props.total} given={props.given} onGive={props.onGive} />}
    />
)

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

type SapoPosFootProps = {
    readonly t: DeskWords
    readonly total: number
    readonly presses: number
    readonly canPay: boolean
    readonly onHold: () => void
    readonly onPay: () => void
}

/** What must be paid, and the two buttons under it. */
export const SapoPosFoot = (props: SapoPosFootProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <SapoPartsToast presses={props.presses} label={props.t("soon")} />
        <div className={SAPO_UI.foot}>
            <span className={SAPO_UI.line}>
                {props.t("mustPay")}
                <b>{sapoMoney(props.t, props.total)}</b>
            </span>
            <SapoPartsButton label={props.t("hold")} look="outline" onPress={props.onHold} />
            <SapoPartsButton label={props.t("pay")} isDisabled={!props.canPay} onPress={props.onPay} />
        </div>
    </Fragment>
)
