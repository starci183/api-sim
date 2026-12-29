import type { RealtimeTopic } from "@modules/platform/realtime"
import type { SimActivityFrame } from "./sim-activity.contracts"

/** The channel every change of the simulator goes out on. */
export const SIM_ACTIVITY_CHANNEL = "sim-activity"

/** A call whose credentials are no shop's is nobody's and not everybody's: the log of a shop does not show it either. */
const isNobodys = (frame: SimActivityFrame): boolean =>
    frame.shop === "" && (frame.type === "call" || (frame.type === "state" && frame.what === "call"))

/** True for a frame that a reader of one shop may get: its own, and what concerns every shop. */
const isSeenAt = (frame: SimActivityFrame, shop: string): boolean =>
    frame.shop === shop || (frame.shop === "" && !isNobodys(frame))

/**
 * The stream of one account. Every account of the simulator sees the same shops, so each gets every frame; with `only`
 * it is the stream of that one shop, and nothing in it tells of another.
 */
export const simActivityTopic = (principalId: string, only?: string): RealtimeTopic<SimActivityFrame> => ({
    channel: SIM_ACTIVITY_CHANNEL,
    owner: principalId,
    ...(only === undefined ? {} : { part: { id: only, takes: (frame) => isSeenAt(frame, only) } }),
})
