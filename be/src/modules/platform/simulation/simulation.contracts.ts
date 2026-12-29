/** The five ways a simulated vendor can behave. */
export type SimulationMode = "normal" | "duplicate" | "slow" | "error" | "expired"

/** What a vendor in mode `error` did before it answered 500: nothing, or the whole job. */
export type SimulationErrorKind = "before" | "after"

/** The mode of one vendor; `remaining` counts the uses left, and null keeps the mode until it is changed. */
export interface SimulationModeSetting {
    readonly mode: SimulationMode
    readonly errorKind: SimulationErrorKind
    readonly remaining: number | null
}

/** The speed of the webhook retries: the vendor's own schedule, or sixty times faster. */
export type SimulationRetrySpeed = "real" | "fast"

/** One header list as it travels: lower-case names, one value each. */
export type SimulationHeaders = Readonly<Record<string, string>>

/** One call the app made to a vendor port. `rawBody` holds the exact bytes. */
export interface SimulationRequest {
    readonly method: string
    readonly path: string
    /** The `:name` parts of the matched route pattern, URL-decoded. */
    readonly params: Readonly<Record<string, string>>
    readonly query: URLSearchParams
    readonly headers: SimulationHeaders
    readonly rawBody: Buffer
}

/** The answer of a vendor. A `json` body is serialised by the engine; `body` goes out byte for byte. */
export interface SimulationResponse {
    readonly status: number
    readonly headers?: SimulationHeaders
    readonly json?: unknown
    readonly body?: string | Buffer
}

/** The settings of the simulated app at one vendor: where its webhook goes and the test keys it holds. Every value is a string. */
export interface SimulationAppSettings {
    readonly webhookUrl: string
    readonly values: Readonly<Record<string, string>>
}

/** One field of the settings form of a vendor. `secret` values are masked in the log and shown on demand. */
export interface SimulationSettingField {
    readonly key: string
    readonly kind: "text" | "secret" | "choice" | "toggle"
    /** The allowed values of a `choice`. */
    readonly choices?: ReadonlyArray<string>
    /** The first value: fixed text, or a random test value with this prefix and this many hex characters. */
    readonly initial: string | { readonly prefix: string; readonly hex: number }
}

/** A webhook a vendor wants to send. The engine serialises, signs, sends, logs and retries it. */
export interface SimulationEvent {
    /** The vendor's own event name, shown in the log. */
    readonly type: string
    readonly payload: unknown
    /** Where it goes when it is not the app's `webhookUrl`: a watch channel names its own address. */
    readonly url?: string
    /** Extra headers of this one event, added before the signing. */
    readonly headers?: SimulationHeaders
}

/** What a vendor signs. `timestampSeconds` is always the real time of this machine, never the simulated clock. */
export interface SimulationSignInput {
    readonly body: Buffer
    readonly settings: SimulationAppSettings
    readonly timestampSeconds: number
    readonly timestampMs: number
    readonly event: SimulationEvent
}

/** The headers the vendor adds, and the exact text it signed (keys left out) for the log. */
export interface SimulationSignature {
    readonly headers: SimulationHeaders
    readonly signedText: string | null
}

/** What the app answered to one webhook try. */
export interface SimulationReceipt {
    readonly status: number
    readonly body: string
}

/** Why a try failed, as a stable code the screens put into words. */
export type SimulationFailure = "status" | "body" | "timeout" | "connection" | "refused"

/** How a vendor judges one answer. */
export type SimulationVerdict =
    | { readonly ok: true }
    | { readonly ok: false; readonly failure: SimulationFailure; readonly retry: boolean }

/** How one vendor sends its webhooks. */
export interface SimulationWebhookPolicy {
    readonly timeoutMs: number
    /** The wait before each retry, in simulated time; an empty list never retries. */
    readonly retryDelaysMs: ReadonlyArray<number>
    /** Whether the vendor publishes this schedule; false when the simulator chose it. */
    readonly scheduleIsPublished: boolean
    serialize(payload: unknown): Buffer
    sign(input: SimulationSignInput): SimulationSignature
    judge(receipt: SimulationReceipt, settings: SimulationAppSettings): SimulationVerdict
    /** Whether a connection failure or a timeout is sent again. */
    readonly retriesUnreachable: boolean
}

/** What a handler of a vendor works with. `state` is that vendor's own data, changed in place and saved by the engine. */
export interface SimulationContext<State> {
    readonly state: State
    readonly settings: SimulationAppSettings
    /** The simulated time, which can be moved forward. */
    now(): Date
    /** A random lower-case hex string of this length. */
    randomHex(length: number): string
    /** The next number of a named sequence of this vendor; it starts after `first`. */
    nextNumber(sequence: string, first: number): number
    /** Queues a webhook and returns the delivery id, or null when no address is set. */
    emit(event: SimulationEvent): string | null
    /** The address of a screen of the simulator, as `/google/consent?request=…`. */
    screenUrl(path: string): string
    /** The address of this vendor's own port. */
    readonly origin: string
    /** Runs `work` once the simulated clock has moved this far; it is kept across `emit` and dropped by a reset. */
    after(delayMs: number, work: (context: SimulationContext<State>) => void): void
}

/** One route of a vendor. The first route whose method and pattern match answers. */
export interface SimulationRoute<State> {
    readonly method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
    /** The vendor's own path with `:name` parts; a last part `*name` takes the rest. */
    readonly pattern: string
    /** `token` routes answer the expired-token error in mode `expired`; `open` routes (sign-in, token exchange) do not. */
    readonly access: "token" | "open"
    handle(
        request: SimulationRequest,
        context: SimulationContext<State>,
    ): SimulationResponse | Promise<SimulationResponse>
}

/** What a control action answers: the ids a test waits for, and what the vendor made. */
export interface SimulationActionResult {
    readonly deliveryIds: ReadonlyArray<string>
    readonly result: unknown
}

/** One thing the person at the screen, or a test, does at a vendor: `POST /_sim/<vendor>/<name>`. */
export interface SimulationAction<State> {
    readonly name: string
    /** Checks the body and throws `SimulationInputError` with a plain sentence when it is wrong. */
    run(
        input: unknown,
        context: SimulationContext<State>,
    ): SimulationActionResult | Promise<SimulationActionResult>
}

/** Everything the engine knows about one vendor. The engine itself names none. */
export interface SimulationVendor<State = unknown> {
    readonly id: string
    readonly title: string
    /** Added to the base of the vendor ports. */
    readonly portOffset: number
    /** The real hosts this vendor replaces; its port accepts them as `Host`, and no webhook ever goes to them. */
    readonly realHosts: ReadonlyArray<string>
    readonly settings: ReadonlyArray<SimulationSettingField>
    readonly webhook: SimulationWebhookPolicy
    readonly routes: ReadonlyArray<SimulationRoute<State>>
    readonly actions: ReadonlyArray<SimulationAction<State>>
    /** Invented data only: `example.test` addresses, made-up names and numbers. It must survive JSON. */
    seed(now: Date): State
    /** The vendor's own shape of a 500. */
    serverError(request: SimulationRequest): SimulationResponse
    /** The vendor's own shape of an expired token. */
    expiredToken(request: SimulationRequest): SimulationResponse
    /** The vendor's own answer to an unknown path. */
    notFound(request: SimulationRequest): SimulationResponse
    /** Invalidates the tokens in use when mode `expired` is set; a refresh then gives a good one. False: the vendor has no refresh, and the mode stays until changed. */
    expireTokens(state: State): boolean
}

/** One try of a webhook. */
export interface SimulationAttempt {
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
}

/** One line of the log. Secrets keep their last four characters only. */
export interface SimulationLogEntry {
    /** Rises by one a line; a reader asks for the lines after the last one it has. */
    readonly sequence: number
    readonly at: string
    readonly vendor: string
    readonly kind: "api" | "webhook" | "control"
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
}

/** What a screen reads about one vendor. */
export interface SimulationVendorView {
    readonly id: string
    readonly title: string
    readonly origin: string
    readonly mode: SimulationModeSetting
    readonly retrySpeed: SimulationRetrySpeed
    readonly settings: SimulationAppSettings
    readonly fields: ReadonlyArray<SimulationSettingField>
    readonly state: unknown
    readonly deliveries: ReadonlyArray<SimulationDelivery>
}
