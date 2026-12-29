import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskRow, DeskSkinProps, MisaDeskState, MisaRequestRecord } from "@/modules/types"
import { day, money } from "./format"
import { Close, RowJobs } from "./pieces"
import { VoucherLines } from "./voucher-lines"

/** The voucher's words, row and record, and what closing and its jobs do. */
interface VoucherProps {
    readonly books: MisaDeskState
    readonly row: DeskRow
    readonly request: MisaRequestRecord
    readonly on: DeskSkinProps["on"]
}

const fieldsOf = (row: DeskRow, request: MisaRequestRecord): ReadonlyArray<readonly [string, string]> => [
    ["f_customerCode", request.customerCode],
    ["f_customer", request.customerName],
    ["f_tax", request.taxCode],
    ["f_address", request.address],
    ["f_memo", request.memo],
    ["f_posted", day(request.date)],
    ["f_date", day(request.date)],
    ["f_number", row.title],
]

/** The sales voucher: its head, its lines and its sums. */
export const Voucher = (props: VoucherProps): ReactElement => {
    const { books, row, request, on } = props
    const { ui } = books
    return (
        <Fragment reason="external: MISA AMIS">
            <div className="misa-window">
                <section className="misa-full">
                    <div className="misa-head">
                        <h2>{ui("voucher", { number: row.title })}</h2>
                        <span className="misa-input">{ui("saleKind")}</span>
                        <span className="misa-grow" />
                        <Close label={ui("close")} close={on.back} />
                    </div>
                    <div className="misa-form">
                        <div className="misa-form__fields">
                            {fieldsOf(row, request).map(([id, value]) => (
                                <span key={id} className="misa-field" data-field={id}>
                                    <span>{ui(id)}</span>
                                    <span className="misa-input">{value}</span>
                                </span>
                            ))}
                        </div>
                        <div className="misa-total">
                            <span className="misa-tag">{ui("noInvoice")}</span>
                            <span>{ui("payable")}</span>
                            <b>{money(request.total)}</b>
                        </div>
                    </div>
                    <VoucherLines ui={ui} lines={request.lines} />
                    <div className="misa-sums">
                        <span>
                            {ui("goodsSum")}: <b>{money(request.goodsTotal)}</b>
                        </span>
                        <span>
                            {ui("vat")}: <b>{money(request.vatTotal)}</b>
                        </span>
                    </div>
                    <div className="misa-bottom">
                        <span className="misa-grow" />
                        <button type="button" className="misa-button misa-button--dark" onClick={on.back}>
                            {ui("close")}
                        </button>
                        <RowJobs row={row} press={on.press} look="misa-button misa-button--dark" />
                    </div>
                </section>
            </div>
        </Fragment>
    )
}
