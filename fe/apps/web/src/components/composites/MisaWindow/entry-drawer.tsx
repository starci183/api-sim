import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskRow, DeskSkinProps, MisaDeskState, MisaEntryRecord } from "@/modules/types"
import { Close, RowJobs } from "./pieces"

/** The words, the record and its row, and what closing and its jobs do. */
interface EntryDrawerProps {
    readonly ui: MisaDeskState["ui"]
    readonly title: string
    readonly row: DeskRow
    readonly entry: MisaEntryRecord | undefined
    readonly on: DeskSkinProps["on"]
}

/** A customer or an item, opened over its list. */
export const EntryDrawer = (props: EntryDrawerProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        <div className="misa-veil misa-veil--side">
            <section className="misa-drawer">
                <div className="misa-drawer__head">
                    <b>{props.title}</b>
                    <Close label={props.ui("close")} close={props.on.back} />
                </div>
                <span className="misa-field">
                    <span>{props.ui("f_name")}</span>
                    <span className="misa-input">{props.entry?.name}</span>
                </span>
                <span className="misa-field">
                    <span>{props.ui("f_ref")}</span>
                    <span className="misa-input">{props.entry?.code}</span>
                </span>
                <span className="misa-grow" />
                <div className="misa-drawer__foot">
                    <RowJobs row={props.row} press={props.on.press} look="misa-button" />
                </div>
            </section>
        </div>
    </Fragment>
)
