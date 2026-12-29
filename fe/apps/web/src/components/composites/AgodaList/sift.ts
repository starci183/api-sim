/** What a field of the search holds. */
const valueOf = (data: FormData, name: string): string => {
    const value = data.get(name)
    return typeof value === "string" ? value : ""
}

/** Shows the cards the fields of the search let through; it asks the simulator for nothing. */
export const sift = (form: HTMLFormElement): void => {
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
