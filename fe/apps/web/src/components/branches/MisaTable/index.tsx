import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import type { MisaDeskState } from "@/modules/types"

/** The word of an empty list. */
interface MisaTableEmptyProps {
    readonly label: string
}

/** What stands under the head of a table with no rows. */
export const MisaTableEmpty = (props: MisaTableEmptyProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        <span className="misa-nodata">
            <MisaGlyph name="file" />
            {props.label}
        </span>
    </Fragment>
)

/** Which rows these are, the words, the columns with the look of their cells, and the rows. */
interface MisaTableProps {
    readonly name: string
    readonly ui: MisaDeskState["ui"]
    readonly heads: ReadonlyArray<readonly [string, string]>
    readonly body: ReadonlyArray<ReactElement | null>
    readonly after?: ReactElement | null
}

/** A table of the books; a narrow window reads each of its rows as a card. */
export const MisaTable = (props: MisaTableProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        <div className="misa-table" data-rows={props.name}>
            <table>
                <thead>
                    <tr>
                        {props.heads.map(([head, look]) => (
                            <th key={head} className={look}>
                                {props.ui(head)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>{props.body}</tbody>
            </table>
            {props.after}
        </div>
    </Fragment>
)
