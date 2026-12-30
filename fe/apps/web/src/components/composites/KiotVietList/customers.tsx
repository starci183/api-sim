import { KiotVietBar, KiotVietGlyph, KiotVietNone, filled, moneyOf } from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV } from "./classNames"
import { menuHead, type KiotVietListingProps } from "./contracts"
import { KiotVietTotals } from "./totals"

/** What KiotVietCustomers is given. */
type KiotVietCustomersProps = KiotVietListingProps

/** The customers of the store. */
export const KiotVietCustomers = (props: KiotVietCustomersProps): ReactElement => {
    const { view, data, words } = props
    const blank = { name: "", contactNumber: "", address: "", comments: "" }
    return (
        <Fragment reason="external: the simulated KiotViet app">
            {props.find?.isSearching === true ? null : (
                <KiotVietBar title={filled(words, "customers")} {...menuHead(props)} />
            )}
            <div className={KV.chips}>
                <button type="button" className={KV.chip} data-off="true" onClick={props.onUnplayed}>
                    {filled(words, "allTime")}
                </button>
            </div>
            <KiotVietTotals
                head={filled(words, "totalSold")}
                count={`${data.customers.length} ${filled(words, "customers").toLowerCase()}`}
                total={moneyOf(
                    data.customers.reduce((sum, each) => sum + Number(each.boughtText.replaceAll(",", "")), 0),
                )}
            />
            <div className={KV.body}>
                <KiotVietNone message={data.customers.length === 0 ? filled(words, "noResult") : ""} />
                {data.customers.map((each) => (
                    <button
                        key={each.id}
                        type="button"
                        className={KV.row}
                        data-enter={view.props.newRowIds.includes(each.id)}
                        onClick={() => view.on.openRow(each.id)}
                    >
                        <span className={KV.rowMain}>
                            <span className={KV.name}>{each.name}</span>
                            <span className={KV.meta}>{each.phone}</span>
                        </span>
                        <span className={KV.rowSide}>{each.boughtText}</span>
                    </button>
                ))}
                <button
                    type="button"
                    className={KV.fab}
                    aria-label={filled(words, "newCustomer")}
                    onClick={() => view.on.ask("kiotviet.add-customer", blank)}
                >
                    <KiotVietGlyph name="plus" />
                </button>
            </div>
        </Fragment>
    )
}
