import type { VendorId } from "@/modules/config"
import type { ActionValue } from "./action"

/** One screen of a vendor: a tab in the address. */
export interface VendorScreenTab {
    readonly id: string
    readonly label: string
    readonly href: string
}

/** The head of a vendor page: its name and its screens as tabs. */
export interface VendorHeader {
    /** The heading over the phone beside the settings. */
    readonly previewTitle: string
    readonly vendor: VendorId
    readonly title: string
    readonly tabsLabel: string
    readonly tabs: ReadonlyArray<VendorScreenTab>
}

/** One thing to choose, by its id. */
export interface WorkbenchChoice {
    readonly id: string
    readonly label: string
}

/** How a field is drawn: `segments` a few short words, `select` a longer list, `ticks` several at once. */
export type WorkbenchFieldLook =
    "text" | "prose" | "number" | "segments" | "radios" | "select" | "switch" | "ticks" | "picture"

/** One field of an action in the reader's words. */
export interface WorkbenchField {
    readonly name: string
    readonly look: WorkbenchFieldLook
    readonly label: string
    readonly hint: string
    readonly placeholder: string
    readonly value: ActionValue
    readonly choices: ReadonlyArray<WorkbenchChoice>
    /** Why it is not accepted, or an empty string. */
    readonly error: string
    readonly minimum: number | undefined
    readonly maximum: number | undefined
    readonly maxLength: number | undefined
}

/** The two colours of a person's initials. */
export interface WorkbenchTone {
    readonly soft: `var(--${string})`
    readonly ink: `var(--${string})`
}

/** The invented person who does it. */
export interface WorkbenchPerson {
    readonly id: string
    readonly name: string
    readonly role: string
    readonly tone: WorkbenchTone | undefined
    readonly people: ReadonlyArray<WorkbenchChoice>
}

/** What came of an action that left no webhook to look at. */
export interface WorkbenchOutcome {
    /** True while the app or its settings lack something the webhook needs. */
    readonly isLacking: boolean
    readonly title: string
    readonly description: string
    /** Where the browser of the person would go now, or an empty string. */
    readonly href: string
    readonly hrefLabel: string
}

/** The form of the chosen action. */
export interface WorkbenchForm {
    readonly actions: ReadonlyArray<WorkbenchChoice>
    readonly actionId: string
    readonly person: WorkbenchPerson | null
    /** The fields from top to bottom; two short ones that belong together share a row. */
    readonly rows: ReadonlyArray<ReadonlyArray<WorkbenchField>>
    readonly sendLabel: string
    readonly outcome: WorkbenchOutcome | null
}

