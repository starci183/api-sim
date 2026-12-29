import type { DynamicsStateData } from "./desk-dynamics365"
import type { HaravanStateData } from "./desk-haravan"
import type { SapoStateData } from "./desk-sapo"
import type { BadgeTone } from "@starci/grammar/common"
import type { SimulationActionBody } from "./action"
import type { LogFact } from "./log"

/** The action of the control API a job runs, and its whole body. */
export interface DeskRun {
    readonly action: string
    readonly body: SimulationActionBody
}

/** The action the form opens on, with what it is filled with. */
export interface DeskAsk {
    readonly actionId: string
    readonly values: Readonly<Record<string, string>>
}

/** One thing that can be done with a row of a desk: at once, or in the form beside the desk. */
export interface DeskJob {
    /**
     * Who does it, where the vendor's app has no button for it (the guest, a booking site): a skin leaves it out and
     * the column beside the frame lists it for the open record.
     */
    readonly aside?: string
    readonly id: string
    readonly label: string
    /** True for one that takes something away or gives it up. */
    readonly isDanger: boolean
    /** The action of the control API and its whole body; null for a job that asks the form. */
    readonly run: DeskRun | null
    /** The action the form opens on, with what it is filled with; null for a job that runs at once. */
    readonly ask: DeskAsk | null
}

/** One record on a desk. The id is the record's own, so a row keeps its place and enters once. */
export interface DeskRow {
    readonly id: string
    readonly title: string
    readonly detail: string
    readonly status: string
    readonly tone: BadgeTone
    readonly facts: ReadonlyArray<LogFact>
    /** Only what is allowed now. */
    readonly jobs: ReadonlyArray<DeskJob>
    /** Why there is nothing to do, when there is no job. */
    readonly note: string
}

/** One kind of record a desk holds: one tab. */
export interface DeskKind {
    readonly id: string
    readonly label: string
    /** What stands there when it holds nothing. */
    readonly empty: string
    readonly rows: ReadonlyArray<DeskRow>
}

/** The desk of one vendor at one shop. */
export interface DeskData {
    /** The vendor's records as its own parser read them, for a skin that needs numbers and lines; null when unread. */
    readonly state: DynamicsDeskState | HaravanDeskState | SapoDeskState | null
    readonly title: string
    readonly organization: string
    /** The address of the shop at the vendor, for a skin that draws a browser. */
    readonly address: string
    readonly kinds: ReadonlyArray<DeskKind>
}

/** The words of a desk, from `workbench.desk.<vendor>`. */
export type DeskWords = (key: string, values?: Readonly<Record<string, string | number | Date>>) => string

/** Makes the desk of a vendor from the data the simulator holds of the shop. */
export type DeskReader = (state: unknown, words: DeskWords) => DeskData

/** The parsed records of one vendor. A vendor with a skin adds its own beside it in `DeskData.state`; a skin narrows by `vendor`. */
export interface DynamicsDeskState {
    readonly vendor: "dynamics365"
    readonly data: DynamicsStateData
    /** The words of the vendor's own screens, by key; the same in every language of the site. */
    readonly words: Readonly<Record<string, string>>
    /**
     * What the screens write for a record, by id and column, where it is not the stored value: moments, money, and
     * `reason`, the vendor's own word for the status.
     */
    readonly shown: Readonly<Record<string, Readonly<Record<string, string>>>>
}

/** The parsed records of Haravan. */
export interface HaravanDeskState {
    readonly vendor: "haravan"
    readonly data: HaravanStateData
    /** The words of the app itself, from the reader's `app` messages. */
    readonly say: DeskWords
}

/** The parsed records of Sapo. */
export interface SapoDeskState {
    readonly vendor: "sapo"
    readonly data: SapoStateData
    /** The words of the app itself, from the reader's `app` messages. */
    readonly say: DeskWords
}
