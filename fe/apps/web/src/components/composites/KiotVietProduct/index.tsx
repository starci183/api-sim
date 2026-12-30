import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { filled } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietRecordingProps } from "@/modules/types"
import { KiotVietPair } from "@/components/leaves/KiotVietPair"
import { KV } from "./classNames"

/** What KiotVietProduct is given. */
type KiotVietProductProps = KiotVietRecordingProps

/** One product: its price and what is in stock. */
export const KiotVietProduct = (props: KiotVietProductProps): ReactElement => {
    const { view, data, words } = props
    const product = data.products.find((each) => each.id === view.props.row?.id)
    if (product === undefined) return <KiotVietBar title="" />
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <KiotVietBar
                title={product.name}
                leave={{ label: filled(words, "back"), icon: "back", go: view.on.back }}
            />
            <div className={KV.body}>
                <div className={KV.card}>
                    <KiotVietPair term={filled(words, "code")} value={product.code} />
                    <KiotVietPair term={filled(words, "name")} value={product.name} />
                    <KiotVietPair term={filled(words, "sellPrice")} value={product.priceText} />
                    <KiotVietPair term={filled(words, "stock")} value={`${product.onHand} ${product.unit}`} />
                </div>
            </div>
            <div className={KV.foot}>
                <div className={KV.buttons}>
                    <button
                        type="button"
                        className={KV.button}
                        data-look="line"
                        onClick={() => props.press(props.jobOf("price"))}
                    >
                        {filled(words, "editPrice")}
                    </button>
                    <button type="button" className={KV.button} onClick={() => props.press(props.jobOf("receive"))}>
                        {filled(words, "receiveStock")}
                    </button>
                </div>
            </div>
        </Fragment>
    )
}
