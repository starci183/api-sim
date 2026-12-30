import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { MisaClose } from "@/components/branches/MisaClose"
import { MisaRowJobs } from "@/components/branches/MisaRowJobs"
import { MisaTable } from "@/components/branches/MisaTable"
import { MisaFigure } from "@/components/leaves/MisaFigure"
import type { DeskRow, DeskSkinProps, MisaDeskState, MisaLine, MisaRequestRecord } from "@/modules/types"

const HEADS: ReadonlyArray<readonly [string, string]> = [
    ["c_itemCode", ""],
    ["c_itemName", ""],
    ["c_unit", ""],
    ["c_quantity", "misa-num"],
    ["c_price", "misa-num"],
    ["c_total", "misa-num"],
]

/** The words and the lines. */
interface VoucherLinesProps {
    readonly ui: MisaDeskState["ui"]
    readonly lines: ReadonlyArray<MisaLine>
}

/** What was sold, line by line. */
const VoucherLines = (props: VoucherLinesProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        <MisaTable
            name="lines"
            ui={props.ui}
            heads={HEADS}
            body={props.lines.map((line, index) => (
                <tr key={`${line.code}-${index}`}>
                    <td data-cell="code">{line.code}</td>
                    <td data-cell="name">{line.name}</td>
                    <td data-cell="more">{line.unit}</td>
                    <td className="misa-num" data-cell="count">
                        <MisaFigure value={line.quantity} kind="quantity" />
                    </td>
                    <td className="misa-num" data-cell="price">
                        <MisaFigure value={line.unitPrice} />
                    </td>
                    <td className="misa-num" data-cell="total">
                        <MisaFigure value={line.amount} />
                    </td>
                </tr>
            ))}
        />
    </Fragment>
)

/** The voucher's words, row and record, and what closing and its jobs do. */
interface MisaVoucherProps {
    readonly books: MisaDeskState
    readonly row: DeskRow
    readonly request: MisaRequestRecord
    readonly on: DeskSkinProps["on"]
}

const fieldsOf = (row: DeskRow, request: MisaRequestRecord): ReadonlyArray<readonly [string, ReactNode]> => [
    ["f_customerCode", request.customerCode],
    ["f_customer", request.customerName],
    ["f_tax", request.taxCode],
    ["f_address", request.address],
    ["f_memo", request.memo],
    ["f_posted", <MisaFigure key="posted" value={request.date} />],
    ["f_date", <MisaFigure key="date" value={request.date} />],
    ["f_number", row.title],
]

/** The sales voucher: its head, its lines and its sums. */
export const MisaVoucher = (props: MisaVoucherProps): ReactElement => {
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
                        <MisaClose label={ui("close")} close={on.back} />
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
                            <b>
                                <MisaFigure value={request.total} />
                            </b>
                        </div>
                    </div>
                    <VoucherLines ui={ui} lines={request.lines} />
                    <div className="misa-sums">
                        <span>
                            {ui("goodsSum")}:{" "}
                            <b>
                                <MisaFigure value={request.goodsTotal} />
                            </b>
                        </span>
                        <span>
                            {ui("vat")}:{" "}
                            <b>
                                <MisaFigure value={request.vatTotal} />
                            </b>
                        </span>
                    </div>
                    <div className="misa-bottom" data-home-bar="light">
                        <span className="misa-grow" />
                        <button type="button" className="misa-button misa-button--dark" onClick={on.back}>
                            {ui("close")}
                        </button>
                        <MisaRowJobs row={row} press={on.press} look="misa-button misa-button--dark" />
                    </div>
                </section>
            </div>
        </Fragment>
    )
}
