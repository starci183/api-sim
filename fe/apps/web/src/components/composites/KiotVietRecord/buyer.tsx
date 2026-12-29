import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV } from "./classNames"

/** Who bought. */
export type KiotVietBuyerProps = { readonly name: string; readonly phone: string }

/** The card of the buyer. */
export const KiotVietBuyer = (props: KiotVietBuyerProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <div className={KV.cardLine}>
            <span className={KV.avatar}>{props.name.slice(0, 1)}</span>
            <span className={KV.lineMain}>
                <span className={KV.name}>{props.name}</span>
                <span className={KV.meta}>{props.phone}</span>
            </span>
        </div>
    </Fragment>
)
