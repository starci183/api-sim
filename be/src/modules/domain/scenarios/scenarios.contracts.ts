import type { SimulationAttempt, SimulationDelivery } from "@modules/platform/simulation"

/** A text in the two languages of the screens. */
export interface ScenarioWords {
    /** Vietnamese. */
    readonly vi: string
    /** English. */
    readonly en: string
}

/** One vendor as a story may touch it. It exists for the types: a story that names another action or input does not compile. */
export interface ScenarioPlace {
    /** The vendor id. */
    readonly id: string
    /** The vendor's own data. */
    readonly state: unknown
    /** The input of each action a story uses, by the action's name. */
    readonly actions: object
}

/** What a shop of a story trades in: the people of a hotel or of a car dealer do not talk about shirts. */
export type ShopTrade = "goods" | "hotel" | "dealer"

/** What a person writes in a story: the same words at every shop, or one wording for each trade. */
export type ScenarioSpeech = string | Readonly<Record<ShopTrade, string>>

/** What a step reads when its turn comes. */
export interface ScenarioMoment<State> {
    /** The id of the person who plays the customer. */
    readonly customer: string
    /** What the shop of the run trades in. */
    readonly trade: ShopTrade
    /** The data of the vendor of this step at the shop of the run, as it is now. */
    readonly state: State
    /** The simulated ISO instant at which the last thing was done; what the app did after it is an answer to it. */
    readonly since: string
    /** What the app wrote last, as a step before kept it by `heard`; empty until then. */
    readonly heard: string
}

/** The names of the actions of a place. */
type DeedName<Place extends ScenarioPlace> = keyof Place["actions"] & string

/** One action with its input. */
interface NamedDeed<Name extends string, State, Input> {
    /** The action, as `POST /_sim/<vendor>/<name>` names it. */
    readonly do: Name
    /** Its input at this moment; null when there is nothing to do it with, and the step is passed over. */
    input(moment: ScenarioMoment<State>): Input | null
}

/** Any one action of the vendor, with the input that one takes. */
type DeedOf<Place extends ScenarioPlace> = {
    [Name in DeedName<Place>]: NamedDeed<Name, Place["state"], Place["actions"][Name]>
}[DeedName<Place>]

/** What every step may say. */
interface StepBase<Id extends string> {
    /** The vendor it happens at; the vendor of the story when absent. */
    readonly at?: Id
    /** The screen it is seen on, at a vendor whose phone has several. */
    readonly screen?: string
}

/** A transfer a customer makes: what they write into the app of their bank. */
export interface ScenarioPayment {
    /** Whole dong. */
    readonly amount: number
    /** The text of the transfer. */
    readonly content: string
}

/** What a step says of the deed in it. */
interface DeedHead<Id extends string, State> extends StepBase<Id> {
    /** What happens, as the person beside the screen would say it. */
    readonly title: ScenarioWords
    /**
     * The transfer this deed is. It is told when the step begins and done some seconds later, so that a screen can show the
     * customer filling it in; null when there is nothing to pay.
     */
    payment?(moment: ScenarioMoment<State>): ScenarioPayment | null
}

/** A person does something at the vendor. */
type DeedStep<Id extends string, State, Deed> = DeedHead<Id, State> & Deed

/** Time passes, as it does between two people. */
interface WaitStep<Id extends string> extends StepBase<Id> {
    /** How long at speed 1, in milliseconds. */
    readonly wait: number
    /** Only for a pause the viewer has to do something in. */
    readonly title?: ScenarioWords
}

/** The app under test is waited for, by what its call left in the vendor's data. */
interface CallStep<Id extends string, State, Deed> extends StepBase<Id> {
    /** The app calls the vendor. */
    readonly expect: "call"
    /** Whether it has done so. */
    what(moment: ScenarioMoment<State>): boolean
    /** The words the app wrote, for a later step to go by: its own order code, its own price. */
    heard?(moment: ScenarioMoment<State>): string
    /** How long the app has, in real milliseconds; the speed does not change it. */
    readonly withinMs: number
    /** What the app is expected to do. */
    readonly title: ScenarioWords
    /** What the simulator shows in the app's place when none is connected; the step says that it is a sample. */
    readonly sample?: Deed
}

/** How the webhooks of the last deed fared: taken at once, not taken, or taken when sent again. */
export type ScenarioDeliverySign = "answered" | "failed" | "resent"

/** The webhooks of the last deed are watched. */
interface DeliveryStep<Id extends string, State> extends StepBase<Id> {
    /** The vendor calls the app. */
    readonly expect: "delivery"
    /** What is expected of the webhooks. */
    readonly what: ScenarioDeliverySign
    /** Whether an app without a webhook address, which fetches what happened, has taken it. */
    taken?(moment: ScenarioMoment<State>): boolean
    /** How long is waited, in real milliseconds; the speed does not change it. */
    readonly withinMs: number
    /** What the app is expected to do. */
    readonly title: ScenarioWords
}

/** The four kinds of a step. */
type StepOf<Id extends string, State, Deed> =
    DeedStep<Id, State, Deed> | WaitStep<Id> | CallStep<Id, State, Deed> | DeliveryStep<Id, State>

/** One step of a story at this place. */
export type ScenarioStepAt<Place extends ScenarioPlace> = StepOf<Place["id"], Place["state"], DeedOf<Place>>

/** Says where a step happens, which a story over several vendors may not leave out. */
interface StepPlace<Id extends string> {
    /** The vendor. */
    readonly at: Id
}

/** One step of a story over several vendors, which says where it happens. */
export type ScenarioStepAcross<Place extends ScenarioPlace> = Place extends ScenarioPlace
    ? ScenarioStepAt<Place> & StepPlace<Place["id"]>
    : never

/** Settings a story needs at a vendor while it plays; those of before come back at its end. */
export interface ScenarioConditions {
    /** The vendor; that of the story when absent. */
    readonly at?: string
    /** Retries sixty times faster than the vendor sends them. */
    readonly retrySpeed?: "fast"
    /** Setting values by key. */
    readonly values?: Readonly<Record<string, string>>
}

/** What every story says of itself. */
interface ScenarioHead {
    /** The id in the control API, `<vendor>-<what>`. */
    readonly id: string
    /** What it is called in a list. */
    readonly title: ScenarioWords
    /** One or two sentences: what happens, and what is worth watching. */
    readonly summary: ScenarioWords
    /** The sample person who plays the customer when the caller names nobody. */
    readonly customer: string
    /** Settings it needs while it plays. */
    readonly conditions?: ScenarioConditions
}

/** A story at one vendor. */
export interface ScenarioAt<Place extends ScenarioPlace> extends ScenarioHead {
    /** The vendor. */
    readonly vendor: Place["id"]
    /** What happens, in order. */
    readonly steps: ReadonlyArray<ScenarioStepAt<Place>>
}

/** The vendor word of a story over several vendors. */
export type ScenarioAcrossVendor = "across"

/** A story over several vendors. */
export interface ScenarioAcross<Place extends ScenarioPlace> extends ScenarioHead {
    /** Always `across`. */
    readonly vendor: ScenarioAcrossVendor
    /** What happens, in order. */
    readonly steps: ReadonlyArray<ScenarioStepAcross<Place>>
}

/** A deed as the runner does it: the vendor's own schema judges its input. */
export interface ScenarioDeed {
    /** The action. */
    readonly do: string
    /** Its input at this moment; null when there is nothing to do it with. */
    input(moment: ScenarioMoment<unknown>): unknown
}

/** A step as the runner plays it, whichever vendor it is at. */
export type ScenarioStep = StepOf<string, unknown, ScenarioDeed>

/** A story as the runner plays it, whichever vendor it is at. */
export interface Scenario extends ScenarioHead {
    /** A vendor id, or `across`. */
    readonly vendor: string
    /** What happens, in order. */
    readonly steps: ReadonlyArray<ScenarioStep>
}

/** What of a connection tells whether an app is connected to it. */
export interface ScenarioConnection<State> {
    /** The vendor's data at the shop. */
    readonly state: State
    /** Where the app takes webhooks; empty when none is set. */
    readonly webhookUrl: string
}

/** The stories of one vendor. */
export interface ScenarioBook<State = unknown> {
    /** A vendor id, or `across`. */
    readonly vendor: string
    /** Its stories, in the order of the list. */
    readonly scenarios: ReadonlyArray<Scenario>
    /** Whether an app is there to call the vendor, where a webhook address does not tell: one that only reads needs none. */
    isConnected?(connection: ScenarioConnection<State>): boolean
}

/**
 * How a step stands: its turn has not come, it is being played, it happened, the app did not do what was expected in time
 * (`missed`), or no app is there to do it (`unconnected`). `reason` tells more; none of them ends the story but `refused`.
 */
export type ScenarioStage = "waiting" | "running" | "done" | "missed" | "unconnected"

/**
 * What stands behind a stage. Of a `missed` step: nothing came in time (`no-answer`), the app answered with an error or not
 * at all (`app-error`), it took the webhook at once so there was no failure to see (`no-failure`), the settings of the shop
 * keep the vendor from sending this webhook (`not-sent`), there was nothing to do the step with (`nothing-there`), or the
 * vendor refused it, which ends the story (`refused`). Of an `unconnected` step: the simulator showed a sample answer in the
 * app's place (`sample`).
 */
export type ScenarioReason =
    "no-answer" | "app-error" | "no-failure" | "not-sent" | "nothing-there" | "refused" | "sample"

/** What came of a step. */
export interface ScenarioOutcome {
    /** How it stands. */
    readonly stage: ScenarioStage
    /** How long it took, in real milliseconds: the app at an expected step, the step itself else; null until then. */
    readonly durationMs: number | null
    /** The HTTP status the app answered a webhook with; null when there is none to tell. */
    readonly status: number | null
    /** What stands behind the stage; null when the stage says all. */
    readonly reason: ScenarioReason | null
    /** The transfer the step is, from its beginning on; null at any other step. */
    readonly payment: ScenarioPayment | null
}

/** The deliveries a step judges. */
export type WatchedDelivery = Pick<SimulationDelivery, "state"> & {
    /** The tries so far, the oldest first. */
    readonly attempts: ReadonlyArray<Pick<SimulationAttempt, "status" | "durationMs" | "failure">>
}

/** One step of a story in a list. */
export interface ScenarioStepView {
    /** Something is done, time passes, or the app is waited for. */
    readonly kind: "do" | "wait" | "expect"
    /** The vendor it happens at. */
    readonly vendor: string
    /** The screen of the vendor it is seen on; null where the vendor has one, or none. */
    readonly screen: string | null
    /** What it says; null for a pause nobody has to know of. */
    readonly title: ScenarioWords | null
}

/** One story in a list. */
export interface ScenarioView {
    /** The id. */
    readonly id: string
    /** The vendor, or `across`. */
    readonly vendor: string
    /** Every vendor it touches, in the order it reaches them. */
    readonly vendors: ReadonlyArray<string>
    /** What it is called. */
    readonly title: ScenarioWords
    /** What happens in it. */
    readonly summary: ScenarioWords
    /** Its steps. */
    readonly steps: ReadonlyArray<ScenarioStepView>
}

/** How fast the pauses pass: as between people, or three times as fast. */
export type ScenarioSpeed = 1 | 3

/** How a run stands: it plays, it came to its end, somebody stopped it, or a step could not be done. */
export type ScenarioRunStage = "playing" | "finished" | "stopped" | "failed"

/** What a run is started with. */
export interface ScenarioStart {
    /** The story. */
    readonly scenario: string
    /** The shop; the first when absent. */
    readonly shop?: string | undefined
    /** Who plays the customer; the one the story names when absent. */
    readonly profile?: string | undefined
    /** How fast; 1 when absent. */
    readonly speed?: ScenarioSpeed | undefined
}

/** One playing of a story. */
export interface ScenarioRunView {
    /** The id of the run. */
    readonly id: string
    /** The story. */
    readonly scenario: string
    /** The vendor of the story, or `across`. */
    readonly vendor: string
    /** The shop it plays at. */
    readonly shop: string
    /** The person who plays the customer. */
    readonly profile: string
    /** How fast. */
    readonly speed: ScenarioSpeed
    /** How it stands. */
    readonly stage: ScenarioRunStage
    /** The real ISO instant it began. */
    readonly startedAt: string
    /** Each step of the story in its order, and what came of it. */
    readonly steps: ReadonlyArray<ScenarioOutcome>
}

/** A run as it is kept while it plays: what is read of it, and what its next step needs. */
export interface KeptRun extends Omit<ScenarioRunView, "stage" | "steps"> {
    /** How it stands. */
    stage: ScenarioRunStage
    /** Each step, replaced as it moves. */
    readonly steps: Array<ScenarioOutcome>
    /** True once it is over, for whatever reason. */
    stopped: boolean
    /** Ends the pause it is in; null before the first one. */
    release: (() => void) | null
    /** The simulated ISO instant of the last deed. */
    since: string
    /** The real instant of the last deed, in milliseconds. */
    deedAt: number
    /** The webhooks the last deed queued. */
    deliveryIds: ReadonlyArray<string>
    /** What the app wrote last, as a step kept it. */
    heard: string
    /** The vendors an app was seen at; one that fetches is not seen while it works on what it took. */
    readonly connected: Set<string>
    /** Whether the app did not take the webhook of the last deed, so its answer is hardly to be expected. */
    unheard: boolean
}

/** Tells whether the reader may see what is at a shop. */
export type ShopIsShown = (shop: string) => boolean
