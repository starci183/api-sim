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

/** Send a webhook again. */
interface ReplayCommand {
    readonly replay: string
}

/** Put a vendor's mode back to normal. */
interface RestoreCommand {
    readonly restore: OverviewVendorId
}

/** One thing that needs a look, with the one command that answers it. */
export interface OverviewAttention {
    readonly id: string
    readonly sentence: string
    readonly actionLabel: string
    /** A webhook to send again, or a vendor whose mode is put back to normal. */
    readonly command: ReplayCommand | RestoreCommand
}

/** The newest webhook of a vendor as its row says it. */
export interface OverviewLatest {
    /** The failing status or failure, drawn as a chip, or an empty string. */
    readonly failure: string
    readonly text: string
    /** What happens next to a failed webhook, or an empty string. */
    readonly note: string
}

/** One vendor as a row of its group. */
export interface OverviewRow {
    readonly id: OverviewVendorId
    readonly name: string
    readonly path: string
    readonly origin: string
    readonly copyLabel: string
    /** The webhook address, or an empty string. */
    readonly webhook: string
    /** Nothing while no webhook was ever sent. */
    readonly latest: OverviewLatest | null
    readonly mode: string
    /** True while the vendor does not behave normally. */
    readonly isFaulty: boolean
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
