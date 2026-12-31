/** The id of a vendor, spelled here because the types stand below the configuration. */
type OverviewVendorId =
    | "zalo"
    | "meta"
    | "telegram"
    | "tiktok"
    | "google"
    | "misa"
    | "ezcloud"
    | "ipos"
    | "agoda"
    | "expedia"
    | "haravan"
    | "sapo"
    | "kiotviet"
    | "booking"
    | "traveloka"
    | "trip"
    | "sepay"
    | "dynamics365"

/** A webhook the vendor gave up on: the one thing only a person can set right. */
export interface OverviewBroken {
    /** The webhook, sent again by the button. */
    readonly id: string
    readonly title: string
    readonly description: string
    /** The lines of the log of this vendor that failed. */
    readonly logHref: string
}

/** A webhook that failed and is still being sent again by itself. */
export interface OverviewRetrying {
    readonly id: string
    readonly vendor: OverviewVendorId
    readonly title: string
    readonly description: string
}

/** A vendor left in a test mode. */
export interface OverviewMode {
    readonly vendor: OverviewVendorId
    readonly name: string
    readonly description: string
}

/** What needs a look, by who has to act. */
export interface OverviewAttention {
    readonly broken: ReadonlyArray<OverviewBroken>
    readonly retrying: ReadonlyArray<OverviewRetrying>
    readonly modes: ReadonlyArray<OverviewMode>
}

/** One vendor as a row of its group. */
export interface OverviewRow {
    readonly id: OverviewVendorId
    readonly name: string
    readonly path: string
    /** The whole address an app calls, as it is copied. */
    readonly origin: string
    /** The same address without its scheme, as the row shows it. */
    readonly address: string
    readonly copyLabel: string
    /** What became of the newest webhook, or why none can go. */
    readonly status: string
    /** True while the newest webhook did not arrive. */
    readonly isFailed: boolean
}

/** The button of an open step. */
interface OverviewStepAction {
    readonly label: string
    readonly href: string
    readonly isMain: boolean
}

/** One step of connecting an app. */
export interface OverviewStep {
    readonly id: string
    readonly number: number
    readonly title: string
    readonly description: string
    readonly isDone: boolean
    /** The button of an open step, or nothing. */
    readonly action: OverviewStepAction | null
}
