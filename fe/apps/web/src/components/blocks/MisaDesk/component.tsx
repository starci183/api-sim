import { Badge, EmptyNotice, Fragment, Section } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { MisaDeskRow } from "@/modules/types"
import { MISA_DESK } from "./classNames"
import "./misa-desk.fragment.css"

/** What the desk draws. */
export interface MisaDeskView {
    readonly title: string
    readonly empty: string
    readonly emptyHint: string
    readonly rows: ReadonlyArray<MisaDeskRow>
}

/** What it reports. */
export interface MisaDeskActions {
    readonly settle: (id: string) => void
}

/** Props for {@link MisaDeskBase}. */
export type MisaDeskBaseProps = { readonly props: MisaDeskView; readonly on: MisaDeskActions }

const Rows = ({ props, on }: MisaDeskBaseProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        <ul className={MISA_DESK.list}>
            {props.rows.map((row) => (
                <li
                    key={row.id}
                    className={row.isNew ? `${MISA_DESK.row} ${MISA_DESK.arrived}` : MISA_DESK.row}
                    onAnimationEnd={() => on.settle(row.id)}
                >
                    <span className={MISA_DESK.line}>
                        <span className={MISA_DESK.name}>{row.title}</span>
                        <Badge tone={row.tone}>{row.status}</Badge>
                    </span>
                    <span className={MISA_DESK.note}>{row.detail}</span>
                    {row.outcome === "" ? null : <span className={MISA_DESK.note}>{row.outcome}</span>}
                </li>
            ))}
        </ul>
    </Fragment>
)

/** The accountant's desk: the vouchers the app under test asked for, and what became of each. */
export const MisaDeskBase = (props: MisaDeskBaseProps): ReactElement => (
    <Section title={props.props.title}>
        {props.props.rows.length === 0 ? (
            <EmptyNotice message={props.props.empty} description={props.props.emptyHint} />
        ) : (
            <Rows {...props} />
        )}
    </Section>
)
