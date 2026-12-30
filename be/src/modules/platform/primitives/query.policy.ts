import type { IdTest, ParameterList, ParameterNumber, QueryParameter } from "./query.contracts"

/** The number a parameter writes, or null when it is absent or no whole number above zero. */
export const positiveWhole = (text: QueryParameter): ParameterNumber => {
    const value = Number(text ?? "")
    return Number.isInteger(value) && value > 0 ? value : null
}

/** The parts of a comma separated parameter, or null when it is absent. */
export const commaList = (text: QueryParameter): ParameterList =>
    text === null || text === "" ? null : text.split(",").map((part) => part.trim())

/** True when a time lies within two bounds; a bound that is no time (`NaN`) bounds nothing. */
export const isWithin = (time: number, min: number, max: number): boolean =>
    (Number.isNaN(min) || time >= min) && (Number.isNaN(max) || time <= max)

/** Only the members of a record that are named; all of them when none are. */
export const pickedMembers = (record: object, names: ParameterList): object =>
    names === null ? record : Object.fromEntries(Object.entries(record).filter(([name]) => names.includes(name)))

/** The test of an id against a list of wanted ids and a lower bound. */
export const idTest = (ids: ParameterList, after: number): IdTest => {
    const wanted = ids === null ? null : new Set(ids)
    return (id) => id > after && (wanted === null || wanted.has(String(id)))
}
