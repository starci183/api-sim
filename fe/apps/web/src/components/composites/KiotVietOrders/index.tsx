import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { filled } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietListingProps } from "@/modules/types"
import { KiotVietDocuments } from "@/components/leaves/KiotVietDocuments"
import { KV } from "./classNames"

/** What KiotVietOrders is given. */
type KiotVietOrdersProps = KiotVietListingProps

/** The orders of the store. */
export const KiotVietOrders = (props: KiotVietOrdersProps): ReactElement => {
    const { view, data, words } = props
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <KiotVietBar title={filled(words, "orders")} {...props.head} />
            <div className={KV.body}>
                <KiotVietDocuments
                    documents={data.orders}
                    isOrder
                    newRowIds={view.props.newRowIds}
                    onOpen={view.on.openRow}
                />
                <button
                    type="button"
                    className={KV.fab}
                    aria-label={filled(words, "newOrder")}
                    onClick={() => view.on.go("sale")}
                >
                    <KiotVietGlyph name="plus" />
                </button>
            </div>
        </Fragment>
    )
}
