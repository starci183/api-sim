import { HaravanBadge, HaravanButton, HaravanGlyph, HARAVAN_UI } from "@/components/branches/HaravanScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { DeskRow, DeskWords } from "@/modules/types"

/** A customer or a product: its name, what is known of it and what can be done. */
type HaravanRecordFactsProps = {
    readonly row: DeskRow
    readonly t: DeskWords
    readonly jobs: ReactNode
    readonly onBack: () => void
}

/** The page of a record that is not an order. */
export const HaravanRecordFacts = (props: HaravanRecordFactsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={HARAVAN_UI.head}>
            <HaravanButton
                label={props.t("back")}
                glyph={<HaravanGlyph name="back" size={16} />}
                onPress={props.onBack}
            />
            <h3>{props.row.title}</h3>
            <HaravanBadge tone={props.row.tone} label={props.row.status} />
        </div>
        <div className={HARAVAN_UI.card}>
            {props.row.facts.map((fact) => (
                <span key={fact.id} className={HARAVAN_UI.line}>
                    <span className={HARAVAN_UI.grow}>{fact.term}</span>
                    <span>{fact.description}</span>
                </span>
            ))}
            <span className={HARAVAN_UI.footer}>{props.jobs}</span>
        </div>
    </Fragment>
)
