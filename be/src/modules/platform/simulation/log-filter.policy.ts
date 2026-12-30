import type { TransformFnParams } from "class-transformer"
import type { SimulationLogEntry } from "./simulation-view.contracts"

/**
 * A text as the log search compares it: lower case, without accents, the barred d (U+0111) read as `d`. The log screen
 * folds the same way, so both find the same lines.
 */
export const foldForSearch = (text: string): string =>
    text.toLowerCase().normalize("NFD").replaceAll(/\p{M}/gu, "").replaceAll(String.fromCodePoint(0x111), "d")

/** The words `true` and `false` of an address as a boolean; anything else stays as it is, for validation to refuse. */
export const queryFlagOf = ({ value }: TransformFnParams): unknown => {
    if (value === "true") return true
    return value === "false" ? false : value
}

/** True for a line the log screen shows as failed: a named failure, no answer, or a status of 400 or more. */
export const isFailedLine = (line: SimulationLogEntry): boolean =>
    line.failure !== null || line.status === null || line.status >= 400

/**
 * The check of one search. The words are looked for as they are (no wildcard) in the masked target only, so a search
 * finds nothing that the log does not show. A search of nothing but spaces keeps every line.
 */
export const targetSearchOf = (words: string): ((line: SimulationLogEntry) => boolean) => {
    const wanted = foldForSearch(words.trim())
    return (line) => foldForSearch(line.target).includes(wanted)
}
