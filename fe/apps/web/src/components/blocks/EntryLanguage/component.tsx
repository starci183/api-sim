import { LanguageChoice, type LanguageChoiceOption } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The languages of the tool and the one the page is in. */
export interface EntryLanguageView {
    /** What the row is, for a screen reader. */
    readonly label: string
    readonly languages: ReadonlyArray<LanguageChoiceOption>
    readonly current: string
}

/** What the row reports. */
export interface EntryLanguageActions {
    readonly change: (locale: string) => void
}

/** Props for {@link EntryLanguageBase}. */
export type EntryLanguageBaseProps = {
    readonly props: EntryLanguageView
    readonly on: EntryLanguageActions
}

const EntryLanguageFace = ({ props, on }: EntryLanguageBaseProps): ReactElement => (
    <LanguageChoice label={props.label} options={props.languages} selectedId={props.current} onChoose={on.change} />
)

/** Draws the names of the languages without reading the address. */
export const EntryLanguageBase = (props: EntryLanguageBaseProps): ReactElement => <EntryLanguageFace {...props} />
