import { KiotVietListHead, KiotVietNone, KiotVietGlyph, filled } from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV } from "./classNames"
import { standing, standingSum, type KiotVietListingProps } from "./contracts"
import { KiotVietDocuments } from "./documents"
import { KiotVietTotals } from "./totals"

/** What KiotVietInvoices is given. */
type KiotVietInvoicesProps = KiotVietListingProps

/** The invoices of the store. */
export const KiotVietInvoices = (props: KiotVietInvoicesProps): ReactElement => {
    const { view, data, words } = props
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
                count={`${standing(data.invoices).length} ${filled(words, "bills")}`}
                total={standingSum(data.invoices)}
            />
            <div className={KV.body}>
                <KiotVietNone message={data.invoices.length === 0 ? filled(words, "noResult") : ""} />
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
