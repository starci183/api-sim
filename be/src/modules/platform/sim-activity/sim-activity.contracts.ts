/** An app under test called a vendor. */
export interface CallFrame {
    /** Says which frame it is. */
    readonly type: "call"
    /** The vendor id. */
    readonly vendor: string
    /** The id of the shop; empty for a call whose credentials are no shop's. */
    readonly shop: string
    /** The sequence of its line in the log. */
    readonly sequence: number
    /** The HTTP method. */
    readonly method: string
    /** The path without its query, which may carry a key. */
    readonly path: string
    /** The status the simulator answered. */
    readonly status: number | null
}

/** Where a webhook stands: on its way, taken by the app, given up, or waiting for its next try. */
export type DeliveryStage = "sending" | "answered" | "failed" | "waiting"

/** A webhook to the app moved on. */
export interface DeliveryFrame {
    /** Says which frame it is. */
    readonly type: "delivery"
    /** The id of the delivery, the same over all its tries. */
    readonly id: string
    /** The vendor id. */
    readonly vendor: string
    /** The id of the shop. */
    readonly shop: string
    /** Where it stands; `sending` leaves before the request does. */
    readonly stage: DeliveryStage
    /** What the app answered; null while it is sent and when no answer came. */
    readonly status: number | null
    /** How long the app took; null while it is sent. */
    readonly durationMs: number | null
    /** Which try this is, the first being 1. */
    readonly attempt: number
}

/** The data of a shop at a vendor changed. */
export interface StateFrame {
    /** Says which frame it is. */
    readonly type: "state"
    /** The vendor id; empty when every vendor changed, as after a reset. */
    readonly vendor: string
    /** The id of the shop; empty when every shop changed. */
    readonly shop: string
    /** What was done, as the action or the kind of work is named. */
    readonly what: string
    /** The id of the thing, when there is one. */
    readonly id: string | null
}

/**
 * Where a step of a demo story stands: begun, done, or an expectation the app did not meet in time (`missed`) or could not
 * meet because no app is connected (`unconnected`). None of them stops the story.
 */
export type ScenarioStepStage = "running" | "done" | "missed" | "unconnected"

/** Where the whole run stands: a step moved, the last step is over, a person stopped it, or a step could not be done. */
export type ScenarioRunStage = "playing" | "finished" | "stopped" | "failed"

/** The step of a story that moved. */
export interface ScenarioStepMove {
    /** Its place in the story, the first being 0. */
    readonly index: number
    /** Where it stands. */
    readonly stage: ScenarioStepStage
    /** How long it took; null while it runs. */
    readonly durationMs: number | null
}

/** A demo story moved on. */
export interface ScenarioFrame {
    /** Says which frame it is. */
    readonly type: "scenario"
    /** The id of the run. */
    readonly run: string
    /** The id of the story. */
    readonly scenario: string
    /** The vendor id; empty for a story across vendors. */
    readonly vendor: string
    /** The id of the shop it is played at. */
    readonly shop: string
    /** Where the run stands. */
    readonly stage: ScenarioRunStage
    /** The step that moved; null when the frame is about the run alone. */
    readonly step: ScenarioStepMove | null
}

/** Something that was set changed: the clock, the shops and people, or the settings of a connection. */
export interface SetupFrame {
    /** What changed. */
    readonly type: "clock" | "shops" | "settings"
    /** The vendor id; empty when it concerns all. */
    readonly vendor: string
    /** The id of the shop; empty when it concerns all. */
    readonly shop: string
}

/** One change of the simulator. It says what changed and never what is in it: the reads stay the truth. */
export type SimActivityFrame = CallFrame | DeliveryFrame | StateFrame | ScenarioFrame | SetupFrame
