import type { FramePart, RealtimeTopic } from "@modules/platform/realtime"
import type { SimActivityFrame } from "./sim-activity.contracts"

/** The channel every change of the simulator goes out on. */
export const SIM_ACTIVITY_CHANNEL = "sim-activity"

/** A call whose credentials are no shop's is nobody's and not everybody's: the log of a shop does not show it either. */
const isNobodys = (frame: SimActivityFrame): boolean =>
    frame.shop === "" && (frame.type === "call" || (frame.type === "state" && frame.what === "call"))

/** Which readers of one shop may get a frame: those of its shop; all of them for what concerns every shop. */
export const simActivityPart = (frame: SimActivityFrame): FramePart => {
    if (frame.shop !== "") return { reach: "only", only: frame.shop }
    return { reach: isNobodys(frame) ? "none" : "every" }
}

/**
 * The stream of one account: every frame, or with `only` those of that one shop, and nothing in it tells of another. Who
 * may ask for which is the guard's: a person with shops of their own always names one.
 */
export const simActivityTopic = (principalId: string, only?: string): RealtimeTopic<SimActivityFrame> => ({
    channel: SIM_ACTIVITY_CHANNEL,
    owner: principalId,
    ...(only === undefined ? {} : { part: only }),
})
