import { KiotVietGlyph, KiotVietTool, filled } from "@/components/leaves/KiotVietGlyph"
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
            <div className={KV.head}>
                <h2 className={KV.headTitle}>{filled(words, "invoices")}</h2>
                <KiotVietTool name="search" label={filled(words, "notHere")} onPress={props.onUnplayed} />
                <KiotVietTool name="sort" label={filled(words, "notHere")} onPress={props.onUnplayed} />
            </div>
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
