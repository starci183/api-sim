import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV } from "./classNames"

/** What a list is named and totalled by. */
export type KiotVietTotalsProps = {
    readonly head: string
    readonly count: string
    readonly total: string
}

/** The sum over a list. */
export const KiotVietTotals = (props: KiotVietTotalsProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <div className={KV.row}>
            <span className={KV.rowMain}>
                <span className={KV.name}>{props.head}</span>
                <span className={KV.meta}>{props.count}</span>
            </span>
            <span className={KV.name}>{props.total}</span>
        </div>
        <div className={KV.spacer} />
    </Fragment>
)
