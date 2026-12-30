import type {
    ShopVendorAccount,
    SimulationAccountShown,
    SimulationActionExample,
    SimulationAppSettings,
    SimulationFailure,
    SimulationHeaders,
    SimulationJsonSchema,
    SimulationSettingField,
    SimulationShop,
} from "@modules/platform/simulation-vendor"

/** The five ways a simulated vendor can behave. */
export type SimulationMode = "normal" | "duplicate" | "slow" | "error" | "expired"

/** What a vendor in mode `error` did before it answered 500: nothing, or the whole job. */
export type SimulationErrorKind = "before" | "after"

/** The mode of one vendor; `remaining` counts the uses left, and null keeps the mode until it is changed. */
export interface SimulationModeSetting {
    /** How the vendor answers while this setting lasts. */
    readonly mode: SimulationMode
    /** Read only in mode `error`: fail before or after the work. */
    readonly errorKind: SimulationErrorKind
    /** Uses left before the vendor is `normal` again; null has no limit. */
    readonly remaining: number | null
}

/** The speed of the webhook retries: the vendor's own schedule, or sixty times faster. */
export type SimulationRetrySpeed = "real" | "fast"

/** What a form needs to run one action. */
export interface SimulationActionForm {
    /** `<vendor>.<action>`: with a property path, a stable key to word the screen by. */
    readonly id: string
    /** The vendor id. */
    readonly vendor: string
    /** The HTTP method that runs it. */
    readonly method: "POST"
    /** The path of the control API that runs it. */
    readonly path: string
    /** The optional query parameters that say at which connection it runs: the shop, and its bank account where each has its own. */
    readonly query: ReadonlyArray<"shop" | "account">
    /** The input the action takes. */
    readonly input: SimulationJsonSchema
    /** One example input; ids of things made at run time (a sign-in request, a publish) stand as placeholders. */
    readonly example: SimulationActionExample
}

/** An action as the MCP server lists it: the form, and the words a model reads to choose it. */
export interface SimulationActionDescription extends SimulationActionForm {
    /** The action name, the `action` of `run_action`. */
    readonly action: string
    /** One line saying what it does. */
    readonly summary: string
}

/** One try of a webhook. */
export interface SimulationAttempt {
    /** 1 for the first try. */
    readonly number: number
    /** The real ISO instant the try started. */
    readonly at: string
    /** The HTTP status of the app; null when no answer came. */
    readonly status: number | null
    /** How long the try took, in milliseconds. */
    readonly durationMs: number
    /** Why it failed; null when it succeeded. */
    readonly failure: SimulationFailure | null
    /** The app's answer, or why it was not sent, with secrets masked. */
    readonly responseBody: string
}

/** One webhook with every try so far. `nextAttemptAt` is simulated time. */
export interface SimulationDelivery {
    /** The id a replay names. */
    readonly id: string
    /** The id of the vendor that sends it. */
    readonly vendor: string
    /** The id of the shop it happened at. */
    readonly shop: string
    /** The event name of the vendor. */
    readonly type: string
    /** The address the tries go to. */
    readonly url: string
    /** `waiting` for a try, `sending` now, or finished as `delivered` or `failed`. */
    readonly state: "waiting" | "sending" | "delivered" | "failed"
    /** The tries so far, the oldest first. */
    readonly attempts: ReadonlyArray<SimulationAttempt>
    /** The simulated ISO instant of the next retry; null when none is planned. */
    readonly nextAttemptAt: string | null
    /** False when the retry waits are the simulator's own guess. */
    readonly scheduleIsPublished: boolean
    /**
     * The retries still to come, the planned one (`nextAttemptAt`) included; 0 once delivered or failed. A retry leaves
     * the number when it begins, so it never rises between two reads unless the delivery is sent again by hand.
     */
    readonly retriesLeft: number
}

/** One line of the log. Secrets keep their last four characters only. */
export interface SimulationLogEntry {
    /** Names the line whatever a reader narrows by: what an address carries, for a sequence counts by the question asked. */
    readonly id: string
    /** Rises by one a line, or by one a line of the shop where one is asked for; a reader asks for the lines after the last one it has. */
    readonly sequence: number
    /** The real ISO instant the line was added. */
    readonly at: string
    /** The vendor id; empty for a change that concerns all, such as the clock. */
    readonly vendor: string
    /** The id of the shop; empty for a change that concerns all, and for a call whose credentials are no shop's. */
    readonly shop: string
    /** A call to a vendor port, a webhook try, or a control change. */
    readonly kind: "api" | "webhook" | "control"
    /** The HTTP method. */
    readonly method: string
    /** The path with its query, or the URL a webhook went to. */
    readonly target: string
    /** The HTTP status; null when a webhook got no answer. */
    readonly status: number | null
    /** How long the exchange took, in milliseconds; 0 for a control change. */
    readonly durationMs: number
    /** The mode the vendor was in; `normal` for a control change. */
    readonly mode: SimulationMode
    /** The headers sent with the request. */
    readonly requestHeaders: SimulationHeaders
    /** The request body as text, at most 20 000 characters; binary shows its size. */
    readonly requestBody: string
    /** The headers of the answer. */
    readonly responseHeaders: SimulationHeaders
    /** The answer body, cut and masked like the request body. */
    readonly responseBody: string
    /** What a webhook signature covered; null otherwise. */
    readonly signedText: string | null
    /** The delivery a webhook line is a try of; null for other lines. */
    readonly deliveryId: string | null
    /** Why a webhook try failed; null for a success and for other lines. */
    readonly failure: SimulationFailure | null
    /** What the simulator says about the line, as a plain sentence; absent on most. */
    readonly note?: string
}

/** One thing a vendor calls the account of a shop by, for a form. */
export interface VendorAccountFieldView {
    /** The key of the value under `fields`. */
    readonly key: string
    /** The form of a value as the source of a regular expression over its whole length. */
    readonly pattern: string
    /** What to say of a value of another form, in English. */
    readonly refusal: string
    /** True when no two shops may hold the same value. */
    readonly isIdentity: boolean
    /** True for a value nobody can read again; the shop says under `secrets` whether it is set. */
    readonly isSecret: boolean
}

/** The account a shop has at a vendor, for a form; the values stand in the shop under `places.<vendor id>`. */
export interface VendorAccountFormView {
    /** What the vendor shows of a shop besides its name. */
    readonly shows: ReadonlyArray<SimulationAccountShown>
    /** What it calls the account. */
    readonly fields: ReadonlyArray<VendorAccountFieldView>
}

/** Whether each secret of an account is set, by key. */
export interface SecretsSet {
    readonly [key: string]: boolean
}

/** The account of a shop at a vendor as anybody may see it. */
export interface ShownVendorAccount extends ShopVendorAccount {
    /** Which of its secrets are set; the values are never shown. */
    readonly secrets: SecretsSet
}

/** The accounts by vendor id. */
export interface ShownVendorAccounts {
    readonly [vendor: string]: ShownVendorAccount
}

/** A shop as anybody may see it. */
export interface ShownShop extends SimulationShop {
    /** Its accounts, with whether their secrets are set. */
    readonly places: ShownVendorAccounts
}

/** What a vendor has at all, so that no screen needs a list of vendor names. */
export interface VendorTraits {
    /** False for a vendor whose API is not simulated: it has no port, and no call or webhook of it is in the log. */
    readonly hasApi: boolean
    /** False for a vendor that sends no webhooks: no address can be set. */
    readonly hasWebhook: boolean
    /** How the app says where the webhooks go: in the settings, or only by a call of the vendor's API; null without webhooks. */
    readonly webhookBy: "setting" | "call" | null
    /** The account a shop has here; null for a vendor that declares none. */
    readonly accountForm: VendorAccountFormView | null
}

/** What a screen reads about one vendor. */
export interface SimulationVendorView extends VendorTraits {
    /** The vendor id. */
    readonly id: string
    /** The id of the shop this is about. */
    readonly shop: string
    /** The connections the shop has here, by the bank account each is reached with; one, named empty, at most vendors. */
    readonly accounts: ReadonlyArray<string>
    /** Which of them this is. */
    readonly account: string
    /** The display name of the vendor. */
    readonly title: string
    /** The local base URL of its port. */
    readonly origin: string
    /** The mode now set. */
    readonly mode: SimulationModeSetting
    /** How fast its webhook retries run. */
    readonly retrySpeed: SimulationRetrySpeed
    /** The app settings, secrets in clear. */
    readonly settings: SimulationAppSettings
    /** The description of each setting, for the form. */
    readonly fields: ReadonlyArray<SimulationSettingField>
    /** The vendor's data, in its own shape. */
    readonly state: unknown
    /** Its webhooks, without the kept body and event. */
    readonly deliveries: ReadonlyArray<SimulationDelivery>
}
