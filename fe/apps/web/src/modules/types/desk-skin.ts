import type { ReactElement } from "react"
import type { DeskData, DeskJob, DeskKind, DeskRow, DeskRun } from "./desk"
import type { WorkbenchForm } from "./workbench"

/** The job that could not be done, on the row it was pressed on. */
export interface DeskFailure {
    readonly rowId: string
    readonly label: string
}

/** The screens a skin draws. A job that asks for input stands on `form`, one that asks to be sure on `dialog`. */
export type DeskSkinScreen = "list" | "record" | "form" | "dialog" | "empty"

/** The job that waits for input or for a yes, and the record it was pressed on; no record for a job of none. */
export interface DeskWaiting {
    readonly rowId: string
    readonly job: DeskJob
}

/** Where the reader stands in a skin. */
export interface DeskPlace {
    /** A page of the skin's own, or null on the records. */
    readonly page: string | null
    readonly kindId: string
    /** Empty on the list. */
    readonly rowId: string
    readonly waiting: DeskWaiting | null
    /** False until the reader has moved: the first screen does not come in. */
    readonly isMoved: boolean
}

/** What every screen of a skin is given: the desk the reader made, and where the reader of the page stands in it. */
export interface DeskSkinView {
    /** The played profile; empty until it is read. */
    readonly playedId: string
    readonly desk: DeskData
    /** The page of the skin that is open, or null on the records. */
    readonly page: string | null
    /** The kind of record on show. */
    readonly kind: DeskKind
    /** The record that is open. */
    readonly row: DeskRow | null
    /** The job that waits for input or for a yes. */
    readonly job: DeskJob | null
    /** The form of the action asked for, on `form` and `dialog`. */
    readonly form: WorkbenchForm | null
    readonly newRowIds: ReadonlyArray<string>
    readonly isPending: boolean
    readonly failed: DeskFailure | null
    /** The simulated moment; undefined before it is read. */
    readonly moment: string | undefined
    /** What the skin keeps from one screen to the next, by name. */
    readonly kept: Readonly<Record<string, string>>
}

/** What a screen of a skin reports. */
export interface DeskSkinActions {
    readonly openKind: (kindId: string) => void
    readonly openRow: (rowId: string) => void
    /** A job of a row: it runs, or leads to `form` or `dialog`. */
    readonly press: (rowId: string, job: DeskJob) => void
    /** A job of no row, such as a new record: its form, with what it starts with. */
    readonly ask: (actionId: string, values: Readonly<Record<string, string>>) => void
    /** The yes of a dialog: the job runs with its own body. */
    readonly confirm: () => void
    /** A field of the form changed. */
    readonly change: (name: string, value: string) => void
    /**
     * The one way out. Without a run it sends the form; how that ended stands in `form.outcome`. With one, an action and its
     * whole body from what a page of the skin holds, it runs it, and resolves false when that could not be done.
     */
    readonly submit: (run?: DeskRun) => Promise<boolean>
    /** Opens a page of the skin, or `list`. */
    readonly go: (pageId: string) => void
    readonly back: () => void
    /** Keeps a value under a name for the other screens of the skin. */
    readonly keep: (name: string, value: string) => void
}

/** Props for one screen of a skin. */
export interface DeskSkinProps {
    readonly props: DeskSkinView
    readonly on: DeskSkinActions
}

/** How a vendor's own app draws its desk. */
export interface DeskSkin {
    /**
     * True when the screens are a customer's and read `playedId`. Without it the reader is the shop's own staff: no row
     * of customers stands over the window and the top bar names no played person.
     */
    readonly usesPlayed?: boolean
    /** `phone`: the iPhone, 390 by 780. `window`: a browser window, 1024 by 720 in the page and 1280 by 800 opened. */
    readonly frame: "phone" | "window"
    readonly screens: Readonly<Record<DeskSkinScreen, (props: DeskSkinProps) => ReactElement | null>>
    /** Pages that are neither a list nor a record, by id: an overview, a menu, a sale. What is typed there is theirs. */
    readonly pages?: Readonly<Record<string, (props: DeskSkinProps) => ReactElement | null>>
    /** The page it opens on, or `list` when left out. */
    readonly start?: string
    /** How a phone app comes to its next screen: pushed from the right, or a sheet from below. */
    readonly motion?: "push" | "sheet"
    /** Which jobs ask to be sure first; the ones that take something away when left out. */
    readonly asksFirst?: (job: DeskJob) => boolean
}
