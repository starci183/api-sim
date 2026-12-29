import type { ScenarioBook } from "./scenarios.contracts"

/** The options of the scenarios capability. */
export interface ScenariosOptions {
    /** The stories, one book for each vendor and one across them. */
    readonly books: ReadonlyArray<ScenarioBook>
}
