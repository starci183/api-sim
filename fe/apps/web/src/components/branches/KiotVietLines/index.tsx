import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { filled } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietDocumentData, KiotVietWords } from "@/modules/types"
import { KV } from "./classNames"

/** The document that is shown, who it is for and the app's words. */
type KiotVietLinesProps = { readonly document: KiotVietDocumentData; readonly words: KiotVietWords }

/** The buyer, the lines and the sums of an invoice or an order. */
export const KiotVietLines = (props: KiotVietLinesProps): ReactElement => {
    const { document, words } = props
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.cardLine}>
                <span className={KV.avatar}>{document.customer.slice(0, 1)}</span>
                <span className={KV.lineMain}>
                    <span className={KV.name}>{document.customer}</span>
                    <span className={KV.meta}>{document.phone}</span>
                </span>
            </div>
            <div className={KV.card}>
                {document.lines.map((line) => (
                    <div key={line.name} className={KV.line}>
                        <span className={KV.thumb}>
                            <KiotVietGlyph name="cube" />
                        </span>
                        <span className={KV.lineMain}>
                            <span className={KV.name}>{line.name}</span>
                            <span className={KV.meta}>{`${line.unit} · ${line.barCode}`}</span>
                            <span className={KV.meta}>{`${line.priceText} x ${line.quantity}`}</span>
                        </span>
                        <strong>{line.totalText}</strong>
                    </div>
                ))}
            </div>
            <div className={KV.card}>
                <div className={KV.sum}>
                    <span>{filled(words, "totalGoods")}</span>
                    <span>{document.totalText}</span>
                </div>
                <div className={KV.sum}>
                    <span>{filled(words, "due")}</span>
                    <span>{document.totalText}</span>
                </div>
                <div className={KV.sum}>
                    <span>{filled(words, "paid")}</span>
                    <strong data-big="true">{document.paidText}</strong>
                </div>
                <span className={KV.meta}>{document.method}</span>
            </div>
            <div className={KV.card}>
                <span className={KV.meta}>{filled(words, "note")}</span>
                <span>{document.note === "" ? filled(words, "noNote") : document.note}</span>
            </div>
        </Fragment>
    )
}
