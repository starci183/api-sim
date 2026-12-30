import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { filled } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KiotVietStepper } from "@/components/branches/KiotVietStepper"
import type { KiotVietStepProps } from "@/modules/types"
import { KV } from "./classNames"

/** What KiotVietBasket is given. */
type KiotVietBasketProps = KiotVietStepProps

/** The one line of the cart and who buys. */
export const KiotVietBasket = (props: KiotVietBasketProps): ReactElement => {
    const { data, words, mode, cart } = props
    const product = data.products.find((each) => each.id === cart.productId)
    const total = props.total
    const title = filled(words, mode === "sell" ? "sale" : "newOrder")
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <KiotVietBar
                title={title}
                leave={{ label: filled(words, "close"), icon: "close", go: () => props.onStep("pick") }}
            />
            <div className={KV.body}>
                <label className={KV.cardField}>
                    <span>{filled(words, "customers")}</span>
                    <select
                        value={cart.customerId}
                        onChange={(event) => props.onChange({ customerId: event.target.value })}
                    >
                        <option value="">{filled(words, "walkIn")}</option>
                        {data.customers.map((customer) => (
                            <option
                                key={customer.id}
                                value={customer.id}
                            >{`${customer.name} - ${customer.phone}`}</option>
                        ))}
                    </select>
                </label>
                <button type="button" className={KV.cardRow} data-off="true" onClick={props.onUnplayed}>
                    <span>{filled(words, "priceBook")}</span>
                </button>
                <div className={KV.card}>
                    <div className={KV.line}>
                        <span className={KV.thumb}>
                            <KiotVietGlyph name="cube" />
                        </span>
                        <span className={KV.lineMain}>
                            <span className={KV.name}>{product?.name}</span>
                            <span className={KV.meta}>{`${product?.priceText ?? ""} x ${cart.quantity}`}</span>
                            <KiotVietStepper
                                quantity={cart.quantity}
                                onChange={(quantity) => props.onChange({ quantity })}
                            />
                        </span>
                        <strong>{total}</strong>
                    </div>
                </div>
            </div>
            <div className={KV.foot}>
                <div className={KV.sum}>
                    <span>{`${filled(words, "totalGoods")} (${cart.quantity})`}</span>
                    <strong>{total}</strong>
                </div>
                <div className={KV.buttons}>
                    {mode === "sell" ? (
                        <button type="button" className={KV.button} data-off="true" onClick={props.onUnplayed}>
                            {filled(words, "saveDraft")}
                        </button>
                    ) : null}
                    <button
                        type="button"
                        className={KV.button}
                        disabled={props.isPending}
                        onClick={mode === "sell" ? () => props.onStep("pay") : props.onSend}
                    >
                        {filled(words, mode === "sell" ? "checkout" : "newOrder")}
                    </button>
                </div>
            </div>
        </Fragment>
    )
}
