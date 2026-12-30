import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { filled } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietStepProps } from "@/modules/types"
import { KV } from "./classNames"

/** How the customer pays, as the action names it. */
const METHODS = [
    { id: "Cash", word: "cash" },
    { id: "Transfer", word: "transfer" },
    { id: "Card", word: "card" },
] as const

/** What KiotVietPay is given. */
type KiotVietPayProps = KiotVietStepProps

/** What the customer owes and how it is paid. */
export const KiotVietPay = (props: KiotVietPayProps): ReactElement => {
    const { words, cart } = props
    const total = props.total
    const sums = [
        { term: "totalGoods", value: total },
        { term: "discount", value: "0" },
        { term: "due", value: total },
        { term: "paid", value: total },
    ]
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <KiotVietBar
                title={filled(words, "checkout")}
                leave={{ label: filled(words, "back"), icon: "back", go: () => props.onStep("cart") }}
            />
            <div className={KV.body}>
                <div className={KV.card}>
                    {sums.map((sum) => (
                        <div key={sum.term} className={KV.sum}>
                            <span>{filled(words, sum.term)}</span>
                            <strong data-big={sum.term === "due"}>{sum.value}</strong>
                        </div>
                    ))}
                    <div className={KV.segments}>
                        {METHODS.map((method) => (
                            <button
                                key={method.id}
                                type="button"
                                data-on={cart.method === method.id}
                                onClick={() => props.onChange({ method: method.id })}
                            >
                                {filled(words, method.word)}
                            </button>
                        ))}
                    </div>
                    <button type="button" data-off="true" onClick={props.onUnplayed}>
                        {filled(words, "addNote")}
                    </button>
                </div>
            </div>
            <div className={KV.foot}>
                <div className={KV.buttons}>
                    <button type="button" className={KV.button} data-off="true" onClick={props.onUnplayed}>
                        {filled(words, "saveDraft")}
                    </button>
                    <button type="button" className={KV.button} disabled={props.isPending} onClick={props.onSend}>
                        {filled(words, "complete")}
                    </button>
                </div>
            </div>
        </Fragment>
    )
}
