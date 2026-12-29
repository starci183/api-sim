import { sapoMoney, sapoSay, SapoButton, SapoScreen, SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps, SapoStateProduct } from "@/modules/types"

const variantsOf = (products: ReadonlyArray<SapoStateProduct>) =>
    products.flatMap((product) =>
        product.variants.map((variant) => ({ ...variant, name: `${product.name} - ${variant.title}` })),
    )

interface StepperProps {
    readonly quantity: number
    readonly onSet: (quantity: number) => void
}

const Stepper = ({ quantity, onSet }: StepperProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={SAPO_UI.pills}>
            <SapoButton label="-" look="outline" onPress={() => onSet(Math.max(1, quantity - 1))} />
            <b>{quantity}</b>
            <SapoButton label="+" look="outline" onPress={() => onSet(quantity + 1)} />
        </span>
    </Fragment>
)

type SapoPosProps = DeskSkinProps

/** The counter: a variant and how many, then the money taken at once. */
export const SapoPos = (props: SapoPosProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const state = props.props.desk.state?.vendor === "sapo" ? props.props.desk.state.data : null
    const variants = variantsOf(state?.products ?? [])
    const [variantId, setVariantId] = useState<number | undefined>(undefined)
    const [quantity, setQuantity] = useState(1)
    const [isFailed, setIsFailed] = useState(false)
    const picked = variants.find((each) => each.id === variantId) ?? variants.at(-1)
    const total = Number(picked?.price ?? 0) * quantity
    const pay = async (): Promise<void> => {
        const body = { variantId: picked?.id ?? 0, quantity }
        const isDone = await props.on.submit({ action: "pos-sale", body })
        setIsFailed(!isDone)
        if (isDone) props.on.openKind("orders")
    }
    const foot = (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.foot}>
                <span className={SAPO_UI.line}>
                    {t("mustPay")}
                    <b>{sapoMoney(t, total)}</b>
                </span>
                <SapoButton
                    label={t("pay")}
                    isDisabled={props.props.isPending || picked === undefined}
                    onPress={() => void pay()}
                />
            </div>
        </Fragment>
    )
    return (
        <SapoScreen
            title={t("counter")}
            left={<SapoButton label={t("back")} look="outline" onPress={() => props.on.go("overview")} />}
            foot={foot}
            body={
                <Fragment reason="external: the simulated vendor's app">
                    <div className={SAPO_UI.section}>
                        <span className={SAPO_UI.muted}>{t("pos")}</span>
                        <select
                            className={SAPO_UI.item}
                            value={picked?.id ?? ""}
                            onChange={(event) => setVariantId(Number(event.target.value))}
                        >
                            {variants.map((each) => (
                                <option key={each.id} value={each.id}>
                                    {each.name} {sapoMoney(t, Number(each.price))}
                                </option>
                            ))}
                        </select>
                        <span className={SAPO_UI.line}>
                            {t("quantity")}
                            <Stepper quantity={quantity} onSet={setQuantity} />
                        </span>
                        <span className={SAPO_UI.line}>
                            {t("customer")}
                            <span>{t("walkIn")}</span>
                        </span>
                        {isFailed ? <p className={SAPO_UI.toast}>{props.props.failed?.label}</p> : null}
                    </div>
                </Fragment>
            }
        />
    )
}
