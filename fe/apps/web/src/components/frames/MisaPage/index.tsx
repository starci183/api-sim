import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { MisaEntryDrawer } from "@/components/composites/MisaEntryDrawer"
import { MisaParties } from "@/components/composites/MisaParties"
import { MisaRequests } from "@/components/composites/MisaRequests"
import { MisaSales } from "@/components/composites/MisaSales"
import { MisaVoucher } from "@/components/composites/MisaVoucher"
import type { DeskSkinProps } from "@/modules/types"
import { MisaShell } from "./component"

/** What the page is given. */
type MisaPageProps = DeskSkinProps

/**
 * A list with its rows or with nothing, and an open record: a voucher takes the window, a customer or an item opens
 * in a drawer over its list.
 */
export const MisaPage = (props: MisaPageProps): ReactElement => {
    const books = props.props.desk.state?.vendor === "misa" ? props.props.desk.state : null
    if (books === null) return <Fragment reason="external: nothing to draw before the books are read">{[]}</Fragment>
    const { row, kind } = props.props
    const screen = { props: props.props, on: props.on }
    if (kind.id === "requests") {
        const over = <MisaRequests props={props.props} on={props.on} books={books} />
        return <MisaShell books={books} screen={screen} over={over} />
    }
    if (kind.id === "vouchers") {
        const request = books.data.requests.find((each) => each.id === row?.id.replace(/^v:/, ""))
        if (row !== null && request !== undefined) {
            return <MisaVoucher books={books} row={row} request={request} on={props.on} />
        }
        const sales = <MisaSales props={props.props} on={props.on} books={books} />
        return <MisaShell books={books} screen={screen} module={sales} />
    }
    const { ui, data } = books
    const isItem = kind.id === "items"
    const entry = (isItem ? data.items : data.customers).find((each) => each.id === row?.id)
    const title = ui(isItem ? "itemForm" : "customerForm")
    const drawer =
        row === null ? undefined : <MisaEntryDrawer ui={ui} title={title} row={row} entry={entry} on={props.on} />
    const parties = <MisaParties props={props.props} on={props.on} books={books} />
    return <MisaShell books={books} screen={screen} module={parties} over={drawer} />
}
