import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietDocumentData } from "@/modules/types"
import { KV } from "./classNames"

/** Documents grouped by day, and what a press on one opens. */
export type KiotVietDocumentsProps = {
    readonly documents: ReadonlyArray<KiotVietDocumentData>
    readonly isOrder: boolean
    readonly newRowIds: ReadonlyArray<string>
    readonly onOpen: (id: string) => void
}

/** The invoices or the orders of a list. */
export const KiotVietDocuments = (props: KiotVietDocumentsProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        {props.documents.map((each, index) => (
            <div key={each.id}>
                {each.day === props.documents[index - 1]?.day ? null : <div className={KV.caption}>{each.day}</div>}
                <button
                    type="button"
                    className={KV.row}
                    data-enter={props.newRowIds.includes(each.id)}
                    onClick={() => props.onOpen(each.id)}
                >
                    <span className={KV.rowMain}>
                        <span className={KV.name}>{each.customer}</span>
                        <span className={KV.meta}>{`${each.time} · ${each.code}`}</span>
                        {each.lines.slice(0, 1).map((line) => (
                            <span key={line.name} className={KV.meta}>{`${line.name} x${line.quantity}`}</span>
                        ))}
                    </span>
                    <span className={KV.rowSide}>
                        {each.totalText}
                        <span className={KV.meta}>{each.method}</span>
                        {props.isOrder || each.tag !== "done" ? (
                            <span className={KV.tag} data-tag={each.tag}>
                                {each.status}
                            </span>
                        ) : null}
                    </span>
                </button>
            </div>
        ))}
    </Fragment>
)
