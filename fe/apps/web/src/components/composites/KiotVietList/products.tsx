import { KiotVietGlyph, KiotVietTool, filled, moneyOf } from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV } from "./classNames"
import type { KiotVietListingProps } from "./contracts"
import { KiotVietTotals } from "./totals"

/** What KiotVietProducts is given. */
type KiotVietProductsProps = KiotVietListingProps

/** The goods of the store. */
export const KiotVietProducts = (props: KiotVietProductsProps): ReactElement => {
    const { view, data, words, onUnplayed } = props
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.head}>
                <h2 className={KV.headTitle}>{filled(words, "goods")}</h2>
                <KiotVietTool name="search" label={filled(words, "notHere")} onPress={onUnplayed} />
                <KiotVietTool name="sort" label={filled(words, "notHere")} onPress={onUnplayed} />
                <KiotVietTool name="more" label={filled(words, "notHere")} onPress={onUnplayed} />
            </div>
            <div className={KV.chips}>
                <button type="button" className={KV.chip} data-off="true" onClick={onUnplayed}>
                    {filled(words, "allKinds")}
                </button>
                <button type="button" className={KV.chip} data-off="true" onClick={onUnplayed}>
                    {filled(words, "sellPrice")}
                </button>
            </div>
            <KiotVietTotals
                head={filled(words, "totalStock")}
                count={`${data.products.length} ${filled(words, "pieces")}`}
                total={moneyOf(data.products.reduce((sum, each) => sum + each.onHand, 0))}
            />
            <div className={KV.body}>
                {data.products.map((each) => (
                    <button key={each.id} type="button" className={KV.row} onClick={() => view.on.openRow(each.id)}>
                        <span className={KV.thumb}>
                            <KiotVietGlyph name="cube" />
                        </span>
                        <span className={KV.lineMain}>
                            <span className={KV.name}>{each.name}</span>
                            <span className={KV.meta}>{`${each.unit} · ${each.code}`}</span>
                        </span>
                        <span className={KV.rowSide}>
                            <span className={KV.name}>{each.priceText}</span>
                            <span className={KV.meta}>{`${filled(words, "stock")}: ${each.onHand} ${each.unit}`}</span>
                        </span>
                    </button>
                ))}
                <button
                    type="button"
                    className={KV.fab}
                    aria-label={filled(words, "goods")}
                    data-off="true"
                    onClick={onUnplayed}
                >
                    <KiotVietGlyph name="plus" />
                </button>
            </div>
        </Fragment>
    )
}
