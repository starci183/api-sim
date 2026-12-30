import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AgodaChoice } from "@/components/leaves/AgodaChoice"
import { AgodaIcon } from "@/components/leaves/AgodaIcon"
import { AgodaOff } from "@/components/leaves/AgodaOff"
import type { AgodaView } from "@/modules/types"
import { AGODA_SEARCH } from "./classNames"

/** What the search is drawn from. */
type AgodaSearchProps = { readonly view: AgodaView }

/** What a field of the search holds. */
const valueOf = (data: FormData, name: string): string => {
    const value = data.get(name)
    return typeof value === "string" ? value : ""
}

/** Shows the cards the fields of the search let through; it asks the simulator for nothing. */
const sift = (form: HTMLFormElement): void => {
    const data = new FormData(form)
    const text = valueOf(data, "text").trim().toLowerCase()
    const [arrival, status] = [valueOf(data, "arrival"), valueOf(data, "status")]
    let shown = 0
    for (const card of form.parentElement?.querySelectorAll<HTMLElement>("[data-arrival]") ?? []) {
        const { find = "", arrival: day, status: has } = card.dataset
        card.hidden = !find.includes(text) || (arrival !== "" && arrival !== day) || (status !== "" && status !== has)
        if (!card.hidden) shown += 1
    }
    form.parentElement?.querySelector("[data-none]")?.toggleAttribute("hidden", shown > 0)
}

/** The search over the reservations: by guest or number, day of arrival and status. Its pills are not played. */
export const AgodaSearch = (props: AgodaSearchProps): ReactElement => {
    const { search, bar } = props.view
    return (
        <Fragment reason="external: the simulated vendor's app">
            <form
                className={AGODA_SEARCH.tint}
                onChange={(event) => sift(event.currentTarget)}
                onSubmit={(event) => {
                    event.preventDefault()
                    sift(event.currentTarget)
                }}
            >
                <h3>{search.title}</h3>
                <label className={AGODA_SEARCH.field}>
                    <AgodaIcon name="search" />
                    <input type="search" name="text" placeholder={search.field} aria-label={search.field} />
                </label>
                <label className={AGODA_SEARCH.field}>
                    <AgodaIcon name="calendar" />
                    <span>{search.dates}</span>
                    <AgodaChoice name="arrival" label={search.dates} options={search.days} />
                </label>
                <button type="submit" className={AGODA_SEARCH.search}>
                    {search.button}
                </button>
                <span className={AGODA_SEARCH.pills}>
                    <AgodaChoice
                        name="status"
                        label={search.statuses[0]?.label ?? ""}
                        options={search.statuses}
                        isPill
                    />
                    {search.filters.map((filter) => (
                        <Fragment key={filter.id} reason="external: the simulated vendor's app">
                            <AgodaOff kind="pill" icon={filter.value} notHere={bar.notHere}>
                                {filter.label}
                            </AgodaOff>
                        </Fragment>
                    ))}
                </span>
            </form>
        </Fragment>
    )
}
