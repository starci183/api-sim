import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { filled } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietStepProps } from "@/modules/types"
import { KV } from "./classNames"

/** What KiotVietReceipt is given. */
type KiotVietReceiptProps = KiotVietStepProps

/** The receipt of the sale just made: the newest invoice. */
export const KiotVietReceipt = (props: KiotVietReceiptProps): ReactElement => {
    const { data, words } = props
    const invoice = data.invoices[0]
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.bar}>
                <span className={KV.barSide}>
                    <button type="button" className={KV.link} onClick={() => props.onStep("pick")}>
                        {filled(words, "close")}
                    </button>
                </span>
                <span className={KV.barTitle} />
                <span className={KV.barSide}>
                    <button
                        type="button"
                        data-off="true"
                        onClick={props.onUnplayed}
                        aria-label={filled(words, "share")}
                    >
                        <KiotVietGlyph name="share" />
                    </button>
                    <button type="button" data-off="true" onClick={props.onUnplayed}>
                        {filled(words, "print")}
                    </button>
                </span>
            </div>
            <div className={KV.body}>
                <div className={KV.card}>
                    <span className={KV.name}>{filled(words, "receiptTitle")}</span>
                    <span className={KV.meta}>{`${data.store} · ${invoice?.branch ?? data.branch}`}</span>
                    <span className={KV.meta}>{`${invoice?.code ?? ""} · ${invoice?.time ?? ""}`}</span>
                </div>
                <div className={KV.card}>
                    {invoice?.lines.map((line) => (
                        <div key={line.name} className={KV.line}>
                            <span className={KV.lineMain}>
                                <span className={KV.name}>{line.name}</span>
                                <span className={KV.meta}>{`${line.priceText} x ${line.quantity}`}</span>
                            </span>
                            <strong>{line.totalText}</strong>
                        </div>
                    ))}
                    <div className={KV.sum}>
                        <span>{filled(words, "paid")}</span>
                        <strong data-big="true">{invoice?.paidText}</strong>
                    </div>
                    <span className={KV.meta}>{invoice?.method}</span>
                </div>
            </div>
        </Fragment>
    )
}
