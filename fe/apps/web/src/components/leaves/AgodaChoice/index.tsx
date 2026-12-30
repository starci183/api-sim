import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { AgodaViewPair } from "@/modules/types"

/** One choice of the search: what it is sent as, and what it can be. */
interface AgodaChoiceProps {
    readonly name: string
    readonly label: string
    readonly options: ReadonlyArray<AgodaViewPair>
    /** True for the choice drawn as a pill; otherwise it fills its field. */
    readonly isPill?: boolean
}

/** A choice of the search over the reservations; the first option is none chosen. */
export const AgodaChoice = (props: AgodaChoiceProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <select
            className={props.isPill === true ? "agoda-app__pill agoda-app__choice" : undefined}
            name={props.name}
            aria-label={props.label}
        >
            {props.options.map((option) => (
                <option key={option.id} value={option.id}>
                    {option.label}
                </option>
            ))}
        </select>
    </Fragment>
)
