import { KiotVietGlyph, KiotVietTool, filled } from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV } from "./classNames"
import { EMPTY_CART, type KiotVietStepProps } from "./contracts"

/** What KiotVietPick is given. */
type KiotVietPickProps = KiotVietStepProps

/** The products, and which way they are sold. */
export const KiotVietPick = (props: KiotVietPickProps): ReactElement => {
    const { data, words, mode } = props
    const take = (productId: string): void => {
        props.onChange({ ...EMPTY_CART, productId })
        props.onStep("cart")
    }
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.head}>
                <h2 className={KV.headTitle}>{filled(words, "sale")}</h2>
                <KiotVietTool name="page" label={filled(words, "notHere")} onPress={props.onUnplayed} />
            </div>
            <div className={KV.chips}>
                <span className={KV.search}>
                    <KiotVietGlyph name="search" />
                    {filled(words, "search")}
                </span>
                <KiotVietTool name="plus" label={filled(words, "notHere")} onPress={props.onUnplayed} />
                <KiotVietTool name="scan" label={filled(words, "notHere")} onPress={props.onUnplayed} />
            </div>
            <div className={KV.row}>
                <span className={KV.name}>
                    {filled(words, "walkIn")}
                    <span className={KV.meta}>{filled(words, "priceBook")}</span>
                </span>
                <KiotVietTool name="sort" label={filled(words, "notHere")} onPress={props.onUnplayed} />
            </div>
            <div className={KV.body}>
                {data.products.map((product) => (
                    <button key={product.id} type="button" className={KV.row} onClick={() => take(product.id)}>
                        <span className={KV.thumb}>
                            <KiotVietGlyph name="cube" />
                        </span>
                        <span className={KV.lineMain}>
                            <span className={KV.name}>{`${product.name} (${product.unit})`}</span>
                            <span className={KV.meta}>{`${product.barCode} · ${product.onHand} ${product.unit}`}</span>
                        </span>
                        <span className={KV.name}>{product.priceText}</span>
                    </button>
                ))}
                <div className={KV.pill}>
                    <button
                        type="button"
                        className={KV.pick}
                        data-on={mode === "order"}
                        onClick={() => props.onMode("order")}
                    >
                        {filled(words, "newOrder")}
                    </button>
                    <button
                        type="button"
                        className={KV.pick}
                        data-on={mode === "sell"}
                        onClick={() => props.onMode("sell")}
                    >
                        {filled(words, "sale")}
                    </button>
                    <button type="button" className={KV.pick} data-off="true" onClick={props.onUnplayed}>
                        <KiotVietGlyph name="more" />
                    </button>
                </div>
            </div>
        </Fragment>
    )
}
