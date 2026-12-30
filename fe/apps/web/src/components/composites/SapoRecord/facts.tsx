import { SapoBadge, SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskRow } from "@/modules/types"

type SapoRecordFactsProps = { readonly row: DeskRow }

/** A customer or a product: its name, its status and what is known of it. */
export const SapoRecordFacts = (props: SapoRecordFactsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={SAPO_UI.grey}>
            <b>{props.row.title}</b>
            <SapoBadge tone={props.row.tone} label={props.row.status} />
        </div>
        <div className={SAPO_UI.section}>
            {props.row.facts.map((fact) => (
                <span key={fact.id} className={SAPO_UI.line}>
                    <span className={SAPO_UI.muted}>{fact.term}</span>
                    {fact.description}
                </span>
            ))}
        </div>
    </Fragment>
)
