import { Badge, EmptyNotice, Fragment, Section } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { AgodaDeskRow } from "@/modules/types"
import { AGODA_DESK } from "./classNames"
import "./agoda-desk.fragment.css"

/** What the desk draws. */
export interface AgodaDeskView {
    readonly title: string
    readonly empty: string
    readonly emptyHint: string
    readonly rows: ReadonlyArray<AgodaDeskRow>
}

/** What it reports. */
export interface AgodaDeskActions {
    readonly settle: (id: string) => void
}

/** Props for {@link AgodaDeskBase}. */
export type AgodaDeskBaseProps = { readonly props: AgodaDeskView; readonly on: AgodaDeskActions }

const Rows = ({ props, on }: AgodaDeskBaseProps): ReactElement => (
    <Fragment reason="external: Agoda">
        <ul className={AGODA_DESK.list}>
            {props.rows.map((row) => (
                <li
                    key={row.id}
                    className={row.isNew ? `${AGODA_DESK.row} ${AGODA_DESK.arrived}` : AGODA_DESK.row}
                    onAnimationEnd={() => on.settle(row.id)}
                >
                    <span className={AGODA_DESK.line}>
                        <span className={AGODA_DESK.name}>{row.title}</span>
                        <Badge tone={row.tone}>{row.status}</Badge>
                    </span>
                    <span className={AGODA_DESK.note}>{row.detail}</span>
                    {row.note === "" ? null : <span className={AGODA_DESK.note}>{row.note}</span>}
                </li>
            ))}
        </ul>
    </Fragment>
)

/** The hotel's desk: its bookings, where each stands and what was said last. */
export const AgodaDeskBase = (props: AgodaDeskBaseProps): ReactElement => (
    <Section title={props.props.title}>
        {props.props.rows.length === 0 ? (
            <EmptyNotice message={props.props.empty} description={props.props.emptyHint} />
        ) : (
            <Rows {...props} />
        )}
    </Section>
)
