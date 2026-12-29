import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { booksOf } from "./format"
import { Parties } from "./parties"
import { Requests } from "./requests"
import { Sales } from "./sales"
import { inShell } from "./shell"

/** What the list screen is given. */
type MisaListProps = DeskSkinProps

/** The list of the kind on show, with its rows or with nothing. */
export const MisaList = (props: MisaListProps): ReactElement => {
    const books = booksOf(props.props)
    if (books === null) return <Fragment reason="external: nothing to draw before the books are read">{[]}</Fragment>
    const { id } = props.props.kind
    if (id === "vouchers") return <Sales props={props.props} on={props.on} books={books} />
    if (id !== "requests") return <Parties props={props.props} on={props.on} books={books} />
    const over = <Requests props={props.props} on={props.on} books={books} />
    return inShell(books, props, { over })
}
