import type { ReactElement } from "react"
import type { DeskData, DeskJob, DeskKind, DeskRow } from "./desk"
import type { WorkbenchForm } from "./workbench"

/** The job that could not be done, on the row it was pressed on. */
export interface DeskFailure {
    readonly rowId: string
    readonly label: string
}

/** The screens a skin draws. A job that asks for input stands on `form`, one that asks to be sure on `dialog`. */
export type DeskSkinScreen = "list" | "record" | "form" | "dialog" | "empty"

/** What every screen of a skin is given: the desk the reader made, and where the reader of the page stands in it. */
export interface DeskSkinView {
    readonly desk: DeskData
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
    /** Sends the form; how it ended stands in `form.outcome`. */
    readonly submit: () => void
    readonly back: () => void
}

/** Props for one screen of a skin. */
export interface DeskSkinProps {
    readonly props: DeskSkinView
    readonly on: DeskSkinActions
}

/** How a vendor's own app draws its desk. */
export interface DeskSkin {
    /** `phone`: the iPhone, 390 by 780. `window`: a browser window, 1024 by 720 in the page and 1280 by 800 opened. */
    readonly frame: "phone" | "window"
    readonly screens: Readonly<Record<DeskSkinScreen, (props: DeskSkinProps) => ReactElement>>
    /** Which jobs ask to be sure first; the ones that take something away when left out. */
    readonly asksFirst?: (job: DeskJob) => boolean
}
