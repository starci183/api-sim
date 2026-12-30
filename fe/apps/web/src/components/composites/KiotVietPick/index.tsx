import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { KiotVietNotice } from "@/components/leaves/KiotVietNotice"
import { filled, productsFound } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { KiotVietStepProps } from "@/modules/types"
import { KV } from "./classNames"

/** What KiotVietPick is given. */
type KiotVietPickProps = KiotVietStepProps

/** The products, and which way they are sold. */
export const KiotVietPick = (props: KiotVietPickProps): ReactElement => {
    const { data, words, mode } = props
    const [query, setQuery] = useState("")
    const take = (productId: string): void => {
        props.onChange({ productId, quantity: 1, customerId: "", method: "Cash" })
        props.onStep("cart")
    }
    const shown = productsFound(data.products, query)
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.head}>
                <h2 className={KV.headTitle}>{filled(words, "sale")}</h2>
                <KiotVietGlyph name="page" label={filled(words, "notHere")} onPress={props.onUnplayed} />
            </div>
            <div className={KV.chips}>
                <label className={KV.search}>
                    <KiotVietGlyph name="search" />
                    <input
                        name="search"
                        value={query}
                        placeholder={filled(words, "search")}
                        aria-label={filled(words, "search")}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </label>
                <KiotVietGlyph name="plus" label={filled(words, "notHere")} onPress={props.onUnplayed} />
                <KiotVietGlyph name="scan" label={filled(words, "notHere")} onPress={props.onUnplayed} />
            </div>
            <div className={KV.row}>
                <span className={KV.name}>
                    {filled(words, "walkIn")}
                    <span className={KV.meta}>{filled(words, "priceBook")}</span>
                </span>
                <KiotVietGlyph name="sort" label={filled(words, "notHere")} onPress={props.onUnplayed} />
            </div>
            <div className={KV.body}>
                <KiotVietNotice tone="none" message={shown.length === 0 ? filled(words, "noResult") : ""} />
                {shown.map((product) => (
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
