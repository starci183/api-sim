import { KiotVietNav, KiotVietToast, filled, kiotvietOf } from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { KV } from "./classNames"
import { KiotVietBasket } from "./basket"
import { EMPTY_CART, type KiotVietCart, type KiotVietSaleMode, type KiotVietSaleStep } from "./contracts"
import { KiotVietPay } from "./pay"
import { KiotVietPick } from "./pick"
import { KiotVietReceipt } from "./receipt"

const STEPS = { pick: KiotVietPick, cart: KiotVietBasket, pay: KiotVietPay, done: KiotVietReceipt } as const

/** What KiotVietSale is given. */
type KiotVietSaleProps = DeskSkinProps

/** Selling at the counter and taking an order: the products, the cart, the payment, the receipt. */
export const KiotVietSale = (props: KiotVietSaleProps): ReactElement => {
    const [taps, setTaps] = useState(0)
    const say = (): void => setTaps((was) => was + 1)
    const [mode, setMode] = useState<KiotVietSaleMode>("sell")
    const [step, setStep] = useState<KiotVietSaleStep>("pick")
    const [cart, setCart] = useState<KiotVietCart>(EMPTY_CART)
    const [isFailed, setIsFailed] = useState(false)
    const state = kiotvietOf(props.props.desk)
    if (state === null) return <div className={KV.app} />
    const { data, words } = state
    const change = (next: Partial<KiotVietCart>): void => setCart((was) => ({ ...was, ...next }))
    const send = async (): Promise<void> => {
        const { productId, quantity, customerId, method } = cart
        const line = { branchId: data.branchId, productId, quantity, ...(customerId === "" ? {} : { customerId }) }
        const run =
            mode === "sell" ? { action: "sell", body: { ...line, method } } : { action: "take-order", body: line }
        const isDone = await props.on.submit(run)
        setIsFailed(!isDone)
        if (!isDone) return
        if (mode === "sell") setStep("done")
        else props.on.openKind("orders")
    }
    const Step = STEPS[step]
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.app}>
                {isFailed ? <div className={KV.failed}>{filled(words, "failed")}</div> : null}
                <Step
                    data={data}
                    words={words}
                    mode={mode}
                    cart={cart}
                    isPending={props.props.isPending}
                    onChange={change}
                    onStep={setStep}
                    onMode={setMode}
                    onSend={() => void send()}
                    onUnplayed={say}
                />
                {step === "pick" ? <KiotVietNav on="sale" words={words} actions={props.on} /> : null}
                <KiotVietToast message={step === "done" ? filled(words, "invoiceMade") : ""} tone="done" />
                <KiotVietToast key={taps} message={taps > 0 ? filled(words, "notHere") : ""} tone="note" />
            </div>
        </Fragment>
    )
}
