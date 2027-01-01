import type { ActionInputSchema } from "./action-input.schema"
import type {
    ShopChatPlace,
    ShopPost,
    ShopProfile,
    ShopReport,
    ShopVendorAccount,
    SimulationOpening,
    SimulationShop,
} from "./shop.contracts"

/** The bytes of a kept picture, or null when there is no such file. */
export type PictureBytes = Buffer | null

/** One header list as it travels: lower-case names, one value each. */
export type SimulationHeaders = Readonly<Record<string, string>>

/** One call the app made to a vendor port. `rawBody` holds the exact bytes. */
export interface SimulationRequest {
    /** The HTTP method as sent, such as `POST`. */
    readonly method: string
    /** The path without the query string. */
    readonly path: string
    /** The `:name` parts of the matched route pattern, URL-decoded. */
    readonly params: Readonly<Record<string, string>>
    /** The parsed query string. */
    readonly query: URLSearchParams
    /** The headers of the call, lower-case names. */
    readonly headers: SimulationHeaders
    /** The body as the exact bytes received, for parsing and signature checks. */
    readonly rawBody: Buffer
}

/** The answer of a vendor. A `json` body is serialised by the engine; `body` goes out byte for byte. */
export interface SimulationResponse {
    /** The HTTP status sent back. */
    readonly status: number
    /** Headers to send; a `json` answer gets its `content-type` without one here. */
    readonly headers?: SimulationHeaders
    /** A value the engine serialises; it wins over `body`. */
    readonly json?: unknown
    /** A body sent as it is when there is no `json`. */
    readonly body?: string | Buffer
    /** A plain sentence for the line of the log, never sent to the app: what the simulator does not do like the real vendor. */
    readonly note?: string
}

/** The settings of the simulated app at one vendor: where its webhook goes and the test keys it holds. Every value is a string. */
export interface SimulationAppSettings {
    /** Where the app takes webhooks; empty when none is set, so none is queued. */
    readonly webhookUrl: string
    /** The setting fields of the vendor by key, such as its test keys. */
    readonly values: Readonly<Record<string, string>>
}

/** How a random test value is made at the first run. */
export interface SimulationRandomValue {
    /** Put in front of the random characters. */
    readonly prefix: string
    /** How many random hex characters follow the prefix. */
    readonly hex: number
}

/** How the value of a shop that is not the built-in one is made, where the built-in one holds a fixed text. */
export interface SimulationRandomNumber {
    /** Put in front of the random digits. */
    readonly prefix: string
    /** How many random digits follow the prefix. */
    readonly digits: number
    /** What follows the digits, when the value does not end with them. */
    readonly tail?: SimulationRandomValue
}

/** One field of the settings form of a vendor. `secret` values are masked in the log and shown on demand. */
export interface SimulationSettingField {
    /** The name under which the value is stored in the app settings. */
    readonly key: string
    /** Which control the screen shows; `toggle` holds `true` or `false`. */
    readonly kind: "text" | "secret" | "choice" | "toggle"
    /** The allowed values of a `choice`. */
    readonly choices?: ReadonlyArray<string>
    /** The first value: fixed text, or a random test value with this prefix and this many hex characters. */
    readonly initial: string | SimulationRandomValue
    /** The first value at every other shop, when `initial` is a fixed text that only one shop can hold. */
    readonly initialElsewhere?: SimulationRandomNumber
    /** True for a value that says whose call it is: two shops cannot hold the same one. */
    readonly identity?: boolean
}

/** What a vendor may show of a shop besides its name. */
export type SimulationAccountShown = Exclude<keyof ShopProfile, "name">

/** Digits a value starts with elsewhere; the same shop always gets the same ones. */
export type SimulationShopNumber = Pick<SimulationRandomNumber, "prefix" | "digits">

/** What every field of a shop's account at a vendor says. */
interface SimulationAccountFieldForm {
    /** The name the value is stored under. */
    readonly key: string
    /** The form of a value, over its whole length. */
    readonly pattern: RegExp
    /** What to say of a value that has another form, as one plain sentence. */
    readonly refusal: string
}

/** Something a vendor calls the account of a shop by, readable by whoever works with the simulator. */
export interface SimulationAccountOpenField extends SimulationAccountFieldForm {
    /** Absent or false: the value is shown. */
    readonly secret?: false
    /** The value at the built-in shop. */
    readonly initial: string
    /** The first value at any other shop: digits made from its id, or a value the vendor makes from that id. */
    readonly initialElsewhere: SimulationShopNumber | ((shopId: string) => string)
    /** True for a value that says whose call it is: two shops cannot hold the same one. */
    readonly identity?: boolean
}

/**
 * A secret somebody types in, maybe a real one, so it is never shown again: every read says only whether it is set. It has at
 * least 8 characters and is an empty text until then: refuse the call, never compare with it. The handlers and `owns` find it in
 * `place.fields`, `seed` and `dress` do not; never write it into the state. A key the simulator makes is a setting of the kind `secret`.
 */
export interface SimulationAccountSecretField extends SimulationAccountFieldForm {
    /** It is kept apart from the shop and never read out. */
    readonly secret: true
}

/** One thing a vendor calls the account of a shop by. */
export type SimulationAccountField = SimulationAccountOpenField | SimulationAccountSecretField

/** The account a shop has at a vendor, as the vendor declares it. The name always belongs to it. */
export interface SimulationAccountForm {
    /** What the vendor really shows of a shop; anything else is refused. */
    readonly shows: ReadonlyArray<SimulationAccountShown>
    /** What it calls the account. */
    readonly fields: ReadonlyArray<SimulationAccountField>
    /** What the built-in shop shows here before somebody sets it up. */
    readonly sample?: Partial<ShopProfile>
}

/** The account of a shop at a vendor, or null at a vendor that declares none. */
export type SimulationPlace = ShopVendorAccount | null

/** A webhook a vendor wants to send. The engine serialises, signs, sends, logs and retries it. */
export interface SimulationEvent {
    /** The vendor's own event name, shown in the log. */
    readonly type: string
    /** The event data that `serialize` turns into the body. */
    readonly payload: unknown
    /** Where it goes when it is not the app's `webhookUrl`: a watch channel names its own address. */
    readonly url?: string
    /** Extra headers of this one event, added before the signing. */
    readonly headers?: SimulationHeaders
}

/** What a vendor signs. `timestampSeconds` is always the real time of this machine, never the simulated clock. */
export interface SimulationSignInput {
    /** The bytes that will be sent, from `serialize`. */
    readonly body: Buffer
    /** The app settings of the vendor, with the keys to sign with. */
    readonly settings: SimulationAppSettings
    /** The real Unix time of this try, in seconds. */
    readonly timestampSeconds: number
    /** The same instant in milliseconds. */
    readonly timestampMs: number
    /** The event as the vendor queued it. */
    readonly event: SimulationEvent
    /** 1 for the first try, 2 for the first retry. */
    readonly attempt: number
}

/** The headers the vendor adds, and the exact text it signed (keys left out) for the log. */
export interface SimulationSignature {
    /** Signature headers added to the call; they win over the event's own. */
    readonly headers: SimulationHeaders
    /** The text that was signed, for the log; null when nothing is signed. */
    readonly signedText: string | null
}

/** What the app answered to one webhook try. */
export interface SimulationReceipt {
    /** The HTTP status the app answered. */
    readonly status: number
    /** The answer body as text. */
    readonly body: string
}

/** Why a try failed, as a stable code the screens put into words. */
export type SimulationFailure = "status" | "body" | "timeout" | "connection" | "refused"

/** How a vendor judges one answer. */
export type SimulationVerdict =
    { readonly ok: true } | { readonly ok: false; readonly failure: SimulationFailure; readonly retry: boolean }

/** What came of one try of a webhook, for a vendor that acts on it. */
export interface SimulationWebhookOutcome {
    /** The event as the vendor queued it. */
    readonly event: SimulationEvent
    /** How the vendor judged the try. */
    readonly verdict: SimulationVerdict
    /** What the app answered, unmasked; null when no answer came. */
    readonly receipt: SimulationReceipt | null
    /** True when no retry follows. */
    readonly isLast: boolean
}

/** A call the app made without an HTTP call of its own, as the log keeps it. */
export interface SimulationCallLine {
    /** The path the call would have had. */
    readonly target: string
    /** What the call carried, as text. */
    readonly requestBody: string
    /** What the vendor made of it; its `note` goes into the line. */
    readonly response: SimulationResponse
}

/** A vendor is done with what it was told, at once or later. */
export type SimulationHeard = void | Promise<void>

/** Why an address was not taken, as a plain sentence, or null when it was. */
export type SimulationRefusal = Promise<string | null>

/** How one vendor sends its webhooks. */
export interface SimulationWebhookPolicy {
    /** How long one try waits for the app, in milliseconds. */
    readonly timeoutMs: number
    /** How long a try of this very event waits, for a vendor whose app sets it itself; absent means `timeoutMs`. */
    timeoutOf?(event: SimulationEvent): number
    /** The wait before each retry, in simulated time; an empty list never retries. */
    readonly retryDelaysMs: ReadonlyArray<number>
    /** Whether the vendor publishes this schedule; false when the simulator chose it. */
    readonly scheduleIsPublished: boolean
    /** How the app says where its webhooks go: in the settings, when absent, or only by a call of the vendor's API. */
    readonly setBy?: "setting" | "call"
    /**
     * Turns the payload of an event into the bytes of the webhook body. `attempt` is 1 for the first send and rises with each
     * planned retry, for a vendor that writes it into the body.
     */
    serialize(payload: unknown, attempt: number): Buffer
    /** Makes the signature headers of one try. */
    sign(input: SimulationSignInput): SimulationSignature
    /** Says from the app's answer whether the webhook arrived and, if not, whether to retry. */
    judge(receipt: SimulationReceipt, settings: SimulationAppSettings): SimulationVerdict
    /** Whether a connection failure or a timeout is sent again. */
    readonly retriesUnreachable: boolean
}

/** One made-up person of the simulator: chosen at the front door and at the sign-in page of every vendor. There is no password. */
export interface SimulationProfile {
    /** The key vendors derive their own ids from, such as `p-an`. */
    readonly id: string
    /** The person's full name. */
    readonly name: string
    /** Always at `example.test`. */
    readonly email: string
    /** An invented Vietnamese number, `84` first and digits only. */
    readonly phone: string
    /** The colour of the avatar, one of a fixed set of names. */
    readonly color: string
    /** The account that made them, which alone sees them; absent for one everybody may play. */
    readonly ownerId?: string
}

/** The id of a queued webhook, or null when no address is set. */
export type SimulationDeliveryId = string | null

/** The query parameters of a call that checks the webhook address, as `hub.challenge`. */
export interface SimulationProbeQuery {
    readonly [name: string]: string
}

/** What the app answered to a call that checks its webhook address, or null when it could not be reached or is not allowed. */
export type SimulationProbe = Promise<SimulationReceipt | null>

/** Work a vendor does later, in simulated time. */
export type SimulationWork<State> = (context: SimulationContext<State>) => void

/** What a waiting call does when it goes on; `isOver` is true when nobody woke it before its time was up. */
export type SimulationResume<State, Result> = (
    context: SimulationContext<State>,
    isOver: boolean,
) => Result | Promise<Result>

/** What a handler of a vendor works with. `state` is that vendor's own data, changed in place and saved by the engine. */
export interface SimulationContext<State> {
    /** The connection this work belongs to: one shop at this vendor, or one bank account of it. */
    readonly connection: string
    /** The shop of that connection, as it is now. */
    readonly shop: SimulationShop
    /** The account of that shop at this vendor, as it is now; null where the vendor declares no form of one. */
    readonly place: SimulationPlace
    /** The saved data of that connection; the data of another shop is out of reach here. */
    readonly state: State
    /** Where the app takes this vendor's webhooks, and the keys. */
    readonly settings: SimulationAppSettings
    /** Every profile; a vendor derives its own ids (a PSID, an open_id) from the profile's id and keeps them in its state. */
    readonly profiles: ReadonlyArray<SimulationProfile>
    /** The simulated time, which can be moved forward. */
    now(): Date
    /** The real time of this machine, for a timestamp that is part of what the vendor signs. */
    realNow(): Date
    /** A random lower-case hex string of this length. */
    randomHex(length: number): string
    /** The next number of a named sequence of this vendor; it starts after `first`. */
    nextNumber(sequence: string, first: number): number
    /** Queues a webhook. */
    emit(event: SimulationEvent): SimulationDeliveryId
    /**
     * Sets where the app takes webhooks, for a vendor whose API lets the app do it; the values given are changed with it and the others
     * stay. Behind the same guard as the settings form: a refused address changes nothing. Retries to the old address are dropped.
     */
    pointWebhook(target: SimulationAppSettings): SimulationRefusal
    /**
     * Why the app may not take webhooks at this address, as one plain sentence, or null. For a call that registers a webhook: the vendor
     * refuses it in its own form at once, not at the first event. Every send is checked again.
     */
    checkWebhookUrl(url: string): SimulationRefusal
    /** Gives up every retry that waits, for a vendor whose app now fetches the events itself. */
    dropRetries(): void
    /** Writes a line for a call the app made inside the answer to a webhook. */
    recordCall(line: SimulationCallLine): void
    /** Holds a call of the app open, in real time, until `wake` or until `timeoutMs` passed, then goes on with the data as it is then. */
    waitFor<Result>(timeoutMs: number, resume: SimulationResume<State, Result>): Promise<Result>
    /** Lets every call of this connection that waits go on. */
    wake(): void
    /** Sends one GET with these query parameters to the app's webhook address, behind the same guard and into the log. */
    probe(query: SimulationProbeQuery): SimulationProbe
    /** The address of a screen of the simulator, as `/google/consent?request=…`; it names the shop unless that is the first. */
    screenUrl(path: string): string
    /** The address of this vendor's own port. */
    readonly origin: string
    /** The address at which this vendor's port serves a kept picture of a shop. */
    pictureUrl(id: string): string
    /** The bytes of a kept picture of a shop, for a vendor whose API hands files over itself; null when it is gone. */
    pictureBytes(id: string): Promise<PictureBytes>
    /** Runs `work` once the simulated clock has moved this far; it is kept across `emit` and dropped by a reset. */
    after(delayMs: number, work: SimulationWork<State>): void
}

/** The answer of a handler, at once or later. */
export type SimulationAnswer = SimulationResponse | Promise<SimulationResponse>

/** One route of a vendor. The first route whose method and pattern match answers. */
export interface SimulationRoute<State> {
    /** The HTTP method that must match. */
    readonly method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
    /** The vendor's own path with `:name` parts; a last part `*name` takes the rest. */
    readonly pattern: string
    /** `token` routes answer the expired-token error in mode `expired`; `open` routes (sign-in, token exchange) do not. */
    readonly access: "token" | "open"
    /** Answers one call that matched the route and passed the mode. */
    handle(request: SimulationRequest, context: SimulationContext<State>): SimulationAnswer
}

/** What a control action answers: the ids a test waits for, and what the vendor made. */
export interface SimulationActionResult {
    /** The webhooks the action queued. */
    readonly deliveryIds: ReadonlyArray<string>
    /** What the vendor made, returned as JSON to the caller. */
    readonly result: unknown
}

/** The outcome of an action, at once or later. */
export type SimulationOutcome = SimulationActionResult | Promise<SimulationActionResult>

/**
 * A JSON Schema, as `z.toJSONSchema` writes it. A field whose legal values are things the vendor already has carries
 * `x-sim-source` (on `items` for a list field): the list that offers the choices, as a dot path into `state` of
 * `GET /_sim/state/<vendor>`, or `"profiles"` for `GET /_sim/profiles`. Lists met on the way are all walked
 * (`posts.comments`); the value is the `id` of an element, or the element itself when the path ends in a text
 * (`grants.profileId`).
 */
export type SimulationJsonSchema = Readonly<Record<string, unknown>>

/** One input that the action accepts, given the data of a fresh simulator. */
export type SimulationActionExample = Readonly<Record<string, unknown>>

/** One thing the person at the screen, or a test, does at a vendor: `POST /_sim/<vendor>/<name>`. */
export interface SimulationAction<State> {
    /** The last part of the action's control path. */
    readonly name: string
    /** One line saying what it does. */
    readonly summary: string
    /** The input as a schema, every field described; the catalog publishes it as JSON Schema. */
    readonly input: ActionInputSchema
    /** One input the action accepts on the data of a fresh simulator. */
    readonly example: SimulationActionExample
    /** Checks the body and throws `SimulationInputError` with a plain sentence when it is wrong. */
    run(input: unknown, context: SimulationContext<State>): SimulationOutcome
}

/** What a connection holds when the engine asks whether a call is its own. */
export interface SimulationOwner<State> {
    /** The saved data, with the tokens and codes given out. */
    readonly state: State
    /** The keys. */
    readonly settings: SimulationAppSettings
    /** The account of the shop at this vendor, with what the vendor calls it; null where it declares no form of one. */
    readonly place: SimulationPlace
}

/** Everything the engine knows about one vendor. The engine itself names none. */
export interface SimulationVendor<State = unknown> {
    /** The key of the vendor in paths, saved data and port names. */
    readonly id: string
    /** The display name of the vendor. */
    readonly title: string
    /** Added to the base of the vendor ports; null for a vendor whose API is not simulated: it has no port and its origin is empty. */
    readonly portOffset: number | null
    /** The real hosts this vendor replaces; its port accepts them as `Host`, and no webhook ever goes to them. */
    readonly realHosts: ReadonlyArray<string>
    /** The fields of the app settings form, with their first values. */
    readonly settings: ReadonlyArray<SimulationSettingField>
    /** How this vendor signs, sends and retries its webhooks; null for one that sends none: no address can be set and nothing is queued. */
    readonly webhook: SimulationWebhookPolicy | null
    /** The account a shop has here: its name and what the vendor calls it. Without it the vendor keeps none. */
    readonly account?: SimulationAccountForm
    /** The vendor API the port serves; the first match answers. */
    readonly routes: ReadonlyArray<SimulationRoute<State>>
    /** What a person or a test can do at this vendor. */
    readonly actions: ReadonlyArray<SimulationAction<State>>
    /**
     * The data a connection starts with: the built-in sample, or what a file tells of the shop. Invented data only:
     * `example.test` addresses, made-up names and numbers. It must survive JSON.
     */
    seed(now: Date, opening: SimulationOpening): State
    /**
     * Whether the credentials of a call (a token, an app id, a code, the name of a file given out) are those of this
     * connection. It decides nothing else: the handlers still check them. With several shops the first that says yes answers.
     */
    owns(request: SimulationRequest, own: SimulationOwner<State>): boolean
    /** Writes what the shop shows into the data; called after a seed, at boot and after every change of the shop. */
    dress?(state: State, shop: SimulationShop, place: SimulationPlace): void
    /** Carries the tokens given to the app from the old data into the new, so a reset or a load leaves it connected. */
    keep?(old: State, fresh: State): void
    /** What a download of the world takes from this data. */
    tell?(state: State, shop: SimulationShop): ShopReport
    /** The parts of a shop with a connection of their own; one, named empty, when absent. */
    parts?(shop: SimulationShop): ReadonlyArray<string>
    /** Where the conversations of a world file can be at this vendor. */
    readonly chatPlaces?: ReadonlyArray<ShopChatPlace>
    /** Where the posts of a world file can stand at this vendor. */
    readonly postPlaces?: ReadonlyArray<ShopPost["on"]>
    /** The vendor's own shape of a 500. */
    serverError(request: SimulationRequest): SimulationResponse
    /** The vendor's own shape of an expired token. */
    expiredToken(request: SimulationRequest): SimulationResponse
    /** The vendor's own answer to an unknown path. */
    notFound(request: SimulationRequest): SimulationResponse
    /**
     * Invalidates the tokens in use when mode `expired` is set. True: the app can get a new token, so the handlers alone refuse the old
     * ones and the mode goes back to `normal` at once. False: there is no refresh; every `token` route answers `expiredToken` while the mode lasts.
     */
    expireTokens(state: State): boolean
    /** Called after each try of a webhook, once the retry is planned: a vendor may read the app's answer or keep the failure. */
    webhookTried?(outcome: SimulationWebhookOutcome, context: SimulationContext<State>): SimulationHeard
    /** Secrets this vendor puts where no name marks them, such as in a path; the log masks them in every text. */
    secretsIn?(text: string): ReadonlyArray<string>
}
