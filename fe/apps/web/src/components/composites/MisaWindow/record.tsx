import type { ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { EntryDrawer } from "./entry-drawer"
import { booksOf, requestOf } from "./format"
import { MisaList } from "./list"
import { Parties } from "./parties"
import { Voucher } from "./voucher"

/** What the record screen is given. */
type MisaRecordProps = DeskSkinProps

/** An open record: a voucher takes the window, a customer or an item opens in a drawer over its list. */
export const MisaRecord = (props: MisaRecordProps): ReactElement => {
    const books = booksOf(props.props)
    const { row, kind } = props.props
    if (books === null || row === null || kind.id === "requests") return <MisaList props={props.props} on={props.on} />
    const request = requestOf(books, row.id)
    if (kind.id === "vouchers" && request !== undefined) {
        return <Voucher books={books} row={row} request={request} on={props.on} />
    }
    const { ui, data } = books
    const isItem = kind.id === "items"
    const entry = (isItem ? data.items : data.customers).find((each) => each.id === row.id)
    const title = ui(isItem ? "itemForm" : "customerForm")
    const drawer = <EntryDrawer ui={ui} title={title} row={row} entry={entry} on={props.on} />
    return <Parties props={props.props} on={props.on} books={books} over={drawer} />
}
