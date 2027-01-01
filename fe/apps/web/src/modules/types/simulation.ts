/** The web app's mirror of the control API's shapes (`be/src/modules/platform/simulation/simulation.contracts.ts`); the two sides import nothing of each other. */

/** The five ways a simulated vendor can behave. */
export type SimulationMode = "normal" | "duplicate" | "slow" | "error" | "expired"

/** What a vendor in mode `error` did before it answered 500: nothing, or the whole job. */
export type SimulationErrorKind = "before" | "after"

/** The mode of one vendor; `remaining` counts the uses left, and null keeps the mode until it is changed. */
interface SimulationModeSetting {
    readonly mode: SimulationMode
    readonly errorKind: SimulationErrorKind
    readonly remaining: number | null
}

/** The speed of the webhook retries: the vendor's own schedule, or sixty times faster. */
export type SimulationRetrySpeed = "real" | "fast"

/** One header list as it travels. */
export type SimulationHeaders = Readonly<Record<string, string>>

/** The webhook address and the test values of the simulated app at one vendor. */
interface SimulationAppSettings {
    readonly webhookUrl: string
    readonly values: Readonly<Record<string, string>>
}

/** One field of the settings form of a vendor. */
export interface SimulationSettingField {
    readonly key: string
    readonly kind: "text" | "secret" | "choice" | "toggle"
    readonly choices?: ReadonlyArray<string> | undefined
}

/** Why a try failed, as a stable code. */
type SimulationFailure = "status" | "body" | "timeout" | "connection" | "refused"

/** One try of a webhook. */
interface SimulationAttempt {
    readonly number: number
    readonly at: string
    readonly status: number | null
    readonly durationMs: number
    readonly failure: SimulationFailure | null
    readonly responseBody: string
}

/** One webhook with every try so far. `nextAttemptAt` is simulated time. */
export interface SimulationDelivery {
    readonly id: string
    readonly vendor: string
    readonly type: string
    readonly url: string
    readonly state: "waiting" | "sending" | "delivered" | "failed"
    readonly attempts: ReadonlyArray<SimulationAttempt>
    readonly nextAttemptAt: string | null
    readonly scheduleIsPublished: boolean
    /** The retries still to come, the planned one counted; 0 once delivered or failed. */
    readonly retriesLeft: number
}

/** What a line of the log records. */
export type SimulationLogKind = "api" | "webhook" | "control"

/** One line of the log. */
export interface SimulationLogEntry {
    /** Names the line whatever the question narrows by; an address carries it. */
    readonly id: string
    readonly sequence: number
    readonly at: string
    readonly vendor: string
    readonly kind: SimulationLogKind
    readonly method: string
    readonly target: string
    readonly status: number | null
    readonly durationMs: number
    readonly mode: SimulationMode
    readonly requestHeaders: SimulationHeaders
    readonly requestBody: string
    readonly responseHeaders: SimulationHeaders
    readonly responseBody: string
    readonly signedText: string | null
    readonly deliveryId: string | null
    readonly failure: SimulationFailure | null
    /** What the vendor adds to the line, such as a method nobody simulates; an older line has none. */
    readonly note?: string | undefined
}

/** The lines of the log after a sequence number, and the last number the server has. */
export interface SimulationLogPage {
    readonly entries: ReadonlyArray<SimulationLogEntry>
    readonly last: number
    /** Which start of the API these lines are of; the numbers begin again at each. An older API does not say it. */
    readonly run?: string | undefined
}

/** What narrows one read of the log. */
export interface SimulationLogQuery {
    /** Only the line of this id. */
    readonly id?: string
    readonly shop?: string
    readonly vendor?: string
    readonly kind?: SimulationLogKind
    readonly after?: number
    /** Lines older than this sequence number. */
    readonly before?: number
    /** Words looked for in the target of a line, at most 200 characters. */
    readonly q?: string
    readonly failed?: boolean
    readonly limit?: number
}

/** One thing a vendor calls the account of a shop by. */
export interface VendorAccountField {
    readonly key: string
    /** The form of a value, as the source of a regular expression. */
    readonly pattern: string
    /** What the server says of a value of another form, in English. */
    readonly refusal: string
    /** True when no two shops may hold the same value. */
    readonly isIdentity: boolean
    /** True for a value nobody can read again; the shop only says whether it is set. */
    readonly isSecret: boolean
}

/** The account a shop has at a vendor: what it shows of the shop, and what it calls the account by. */
export interface VendorAccountForm {
    readonly shows: ReadonlyArray<string>
    readonly fields: ReadonlyArray<VendorAccountField>
}

/** What a vendor has at all, so that no screen needs a list of vendor names. */
export interface VendorTraits {
    readonly hasApi: boolean
    readonly hasWebhook: boolean
    /** Where the webhooks go is said in the settings, or only by a call of the vendor's API. */
    readonly webhookBy: "setting" | "call" | null
    readonly accountForm: VendorAccountForm | null
}

/** One webhook address an app registered by call. */
export interface RegisteredHook {
    readonly id: string
    readonly type: string
    readonly url: string
    /** False once the vendor stopped sending to it. */
    readonly isActive: boolean
}

/** One row of the vendor list. */
export interface SimulationVendorSummary extends VendorTraits {
    readonly id: string
    readonly title: string
    readonly origin: string
    readonly mode: SimulationModeSetting
    readonly retrySpeed: SimulationRetrySpeed
    readonly webhookUrl: string
}

/** What a screen reads about one vendor. */
export interface SimulationVendorView extends VendorTraits {
    /** The shop this is about. */
    readonly shop: string
    /** The bank account each connection of the shop is reached by; one empty entry where the vendor keeps one. */
    readonly accounts: ReadonlyArray<string>
    readonly account: string
    readonly id: string
    readonly title: string
    readonly origin: string
    readonly mode: SimulationModeSetting
    readonly retrySpeed: SimulationRetrySpeed
    readonly settings: SimulationAppSettings
    readonly fields: ReadonlyArray<SimulationSettingField>
    /** The vendor's own data, read by that vendor's screens. */
    readonly state?: unknown
    readonly deliveries: ReadonlyArray<SimulationDelivery>
}

/** What the settings form saves. */
export interface SimulationAppChange {
    readonly webhookUrl?: string
    readonly values?: Readonly<Record<string, string>>
}

/** What the control bar asks of a vendor's mode. */
export interface SimulationModeChange {
    readonly mode: SimulationMode
    readonly times?: number
    readonly errorKind?: SimulationErrorKind
}

/** One made-up person of the simulator. */
export interface SimulationProfile {
    readonly id: string
    readonly name: string
    readonly email: string
    readonly phone: string
    readonly color: string
    /** The account that made them; absent for one everybody may play. */
    readonly ownerId?: string | undefined
}

/** What the reader may do in this simulator. */
export interface SimulationViewer {
    readonly id: string
    /** Whether the reader may change what everybody has: the clock, and the whole simulator by a file. */
    readonly isOperator: boolean
    /** Whether everybody here has the same shops. */
    readonly isShared: boolean
}

/** What a person fills in to create or change a profile. */
export interface SimulationProfileDraft {
    readonly name: string
    readonly email: string
    readonly phone: string
    readonly color: string
}

/** The simulated time and how far it stands ahead of this computer's clock. */
export interface SimulationClock {
    readonly now: string
    readonly offsetMs: number
}

/** A move of the simulated clock. */
export interface SimulationClockMove {
    readonly forwardMs?: number
    readonly reset?: true
}

/** A refusal of the control API, or `unreachable` when no answer came. */
export interface SimulationProblem {
    readonly code: string
    readonly message: string
}
