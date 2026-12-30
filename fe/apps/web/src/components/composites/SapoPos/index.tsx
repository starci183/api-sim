import { sapoSay, SapoScreen } from "@/components/branches/SapoScreen"
import { SapoPartsIconButton } from "@/components/leaves/SapoParts"
import { SapoGlyph } from "@/components/leaves/SapoGlyph"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps, SapoStateProduct } from "@/modules/types"
import { SapoPosPay, SapoPosCart, SapoPosTotals, SapoPosFoot } from "./component"

const variantsOf = (products: ReadonlyArray<SapoStateProduct>) =>
    products.flatMap((product) =>
        product.variants.map((variant) => ({ ...variant, name: `${product.name} - ${variant.title}` })),
    )

/** The form asked for, or the last one with enough on hand. */
const pickedOf = (variants: ReturnType<typeof variantsOf>, variantId: number | undefined, quantity: number) =>
    variants.find((each) => each.id === variantId) ?? variants.findLast((each) => each.inventory_quantity > quantity)

type SapoPosProps = DeskSkinProps

/** The counter: a variant and how many, then the money taken at once. */
export const SapoPos = (props: SapoPosProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const state = props.props.desk.state?.vendor === "sapo" ? props.props.desk.state.data : null
    const variants = variantsOf(state?.products ?? [])
    const [variantId, setVariantId] = useState<number | undefined>(undefined)
    const [quantity, setQuantity] = useState(1)
    const [isPaying, setIsPaying] = useState(false)
    const [given, setGiven] = useState<number | null>(null)
    const [isFailed, setIsFailed] = useState(false)
    const [presses, setPresses] = useState(0)
    const soon = (): void => setPresses((count) => count + 1)
    const picked = pickedOf(variants, variantId, quantity)
    const total = Number(picked?.price ?? 0) * quantity
    const handed = given === null || given < total ? total : given
    const finish = async (): Promise<void> => {
        const isDone = await props.on.submit({ action: "pos-sale", body: { variantId: picked?.id ?? 0, quantity } })
        setIsFailed(!isDone)
        setIsPaying(false)
        if (isDone) props.on.openKind("orders")
    }
    const back = (
        <SapoPartsIconButton
            label={t("back")}
            icon={<SapoGlyph name="back" size={24} />}
            onPress={() => (isPaying ? setIsPaying(false) : props.on.go("overview"))}
        />
    )
    if (isPaying) {
        return (
            <SapoPosPay
                t={t}
                back={back}
                total={total}
                given={handed}
                isPending={props.props.isPending}
                onGive={setGiven}
                onFinish={() => void finish()}
            />
        )
    }
    return (
        <SapoScreen
            title={`${t("counter")} · ${t("mainBranch")}`}
            isBlue
            left={back}
            right={
                <SapoPartsIconButton
                    label={t("menu")}
                    icon={<SapoGlyph name="menu" size={24} />}
                    isDimmed
                    onPress={soon}
                />
            }
            foot={
                <SapoPosFoot
                    t={t}
                    total={total}
                    presses={presses}
                    canPay={picked !== undefined}
                    onHold={soon}
                    onPay={() => setIsPaying(true)}
                />
            }
            body={
                <>
                    <SapoPosCart
                        t={t}
                        variants={variants}
                        picked={picked}
                        quantity={quantity}
                        failed={isFailed ? (props.props.failed?.label ?? "") : ""}
                        onPick={setVariantId}
                        onQuantity={setQuantity}
                    />
                    <SapoPosTotals t={t} total={total} quantity={quantity} />
                </>
            }
        />
    )
}
