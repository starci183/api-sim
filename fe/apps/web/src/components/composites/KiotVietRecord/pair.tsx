import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV } from "./classNames"

/** One basic fact: what it is called and what it holds. */
export type KiotVietPairProps = { readonly term: string; readonly value: string }

/** One fact of a record. */
export const KiotVietPair = (props: KiotVietPairProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <div className={KV.pairs}>
            <span className={KV.rowMain}>
                <span className={KV.meta}>{props.term}</span>
                <span>{props.value}</span>
            </span>
        </div>
    </Fragment>
)
