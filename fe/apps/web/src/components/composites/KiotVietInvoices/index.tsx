import { KiotVietListHead } from "@/components/branches/KiotVietListHead"
import { KiotVietNotice } from "@/components/leaves/KiotVietNotice"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { filled, moneyOf } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietListingProps } from "@/modules/types"
import { KiotVietDocuments } from "@/components/leaves/KiotVietDocuments"
import { KiotVietTotals } from "@/components/leaves/KiotVietTotals"
import { KV } from "./classNames"

/** What KiotVietInvoices is given. */
type KiotVietInvoicesProps = KiotVietListingProps

/** The invoices of the store. */
export const KiotVietInvoices = (props: KiotVietInvoicesProps): ReactElement => {
    const { view, data, words } = props
    // a cancelled invoice is listed, but neither counted nor summed, as in the overview
    const standing = data.invoices.filter((each) => each.tag !== "cancelled")
    return (
        <Fragment reason="external: the simulated KiotViet app">
            {props.find?.isSearching === true ? null : (
                <KiotVietListHead
                    title={filled(words, "invoices")}
                    words={words}
                    onSearch={props.find?.openSearch ?? props.onUnplayed}
                    onSort={props.find?.openSort ?? props.onUnplayed}
                />
            )}
            <div className={KV.chips}>
                <button type="button" className={KV.chip} data-off="true" onClick={props.onUnplayed}>
                    <KiotVietGlyph name="filter" />
                    {filled(words, "thisMonth")}
                </button>
            </div>
            <KiotVietTotals
                head={filled(words, "totalGoods")}
                count={`${standing.length} ${filled(words, "bills")}`}
                total={moneyOf(standing.reduce((sum, each) => sum + each.total, 0))}
            />
            <div className={KV.body}>
                <KiotVietNotice tone="none" message={data.invoices.length === 0 ? filled(words, "noResult") : ""} />
                <KiotVietDocuments
                    documents={data.invoices}
                    isOrder={false}
                    newRowIds={view.props.newRowIds}
                    onOpen={view.on.openRow}
                />
                <button
                    type="button"
                    className={KV.fab}
                    aria-label={filled(words, "sale")}
                    onClick={() => view.on.go("sale")}
                >
                    <KiotVietGlyph name="plus" />
                </button>
            </div>
        </Fragment>
    )
}
