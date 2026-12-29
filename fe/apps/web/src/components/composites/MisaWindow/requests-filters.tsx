import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import type { MisaDeskState } from "@/modules/types"

const TYPES = [13, 20, 11, 5, 1]

/** The statuses of the filter, each with the tone its rows carry. */
const STATES: ReadonlyArray<readonly [string, string]> = [
    ["waiting", "warning"],
    ["booked", "success"],
    ["failed", "danger"],
]

/** The accountant's choices above the list; the list takes them when the button is pressed. */
export interface Filter {
    readonly type: string
    readonly state: string
}

/** What is chosen, and what the button and the link do. */
interface FiltersProps {
    readonly ui: MisaDeskState["ui"]
    readonly chosen: Filter
    readonly choose: (filter: Filter) => void
    readonly apply: () => void
    readonly openConnect: () => void
}

/** The row of choices above the requests. */
export const Filters = (props: FiltersProps): ReactElement => {
    const { ui, chosen } = props
    const [isOpen, setIsOpen] = useState(false)
    return (
        <Fragment reason="external: MISA AMIS">
            <button
                type="button"
                className="misa-fold misa-narrow"
                aria-expanded={isOpen}
                onClick={() => setIsOpen(!isOpen)}
            >
                {ui("filters")}
                <MisaGlyph name="caret" />
            </button>
            <div className="misa-filters" data-open={isOpen}>
                <label className="misa-field">
                    <span>{ui("type")} *</span>
                    <select value={chosen.type} onChange={(e) => props.choose({ ...chosen, type: e.target.value })}>
                        <option value="">{ui("all")}</option>
                        {TYPES.map((type) => (
                            <option key={type} value={String(type)}>
                                {ui(`type_${type}`)}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="misa-field">
                    <span>{ui("state")} *</span>
                    <select value={chosen.state} onChange={(e) => props.choose({ ...chosen, state: e.target.value })}>
                        <option value="">{ui("all")}</option>
                        {STATES.map(([state, tone]) => (
                            <option key={state} value={tone}>
                                {ui(`state_${state}`)}
                            </option>
                        ))}
                    </select>
                </label>
                <button type="button" className="misa-button misa-button--green" onClick={props.apply}>
                    {ui("fetch")}
                </button>
                <span className="misa-grow" />
                <button type="button" className="misa-link misa-wide" onClick={props.openConnect}>
                    <MisaGlyph name="gear" />
                    {ui("connectData")}
                </button>
            </div>
        </Fragment>
    )
}
