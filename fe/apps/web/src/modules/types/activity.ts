/** What a push of the simulator is about. */
export type SimulationPushType = "call" | "delivery" | "state" | "scenario" | "clock" | "shops" | "settings"

/** One push of the activity stream: it says what changed and where, and the reads say what it is now. */
export interface SimulationPush {
    readonly type: SimulationPushType
    /** The vendor it happened at; an empty string for something that is about every vendor. */
    readonly vendor: string
    /** The shop it happened in; an empty string for something that is about every shop. */
    readonly shop: string
}
