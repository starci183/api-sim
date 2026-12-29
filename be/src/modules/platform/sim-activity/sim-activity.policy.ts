import type { RealtimeTopic } from "@modules/platform/realtime"
import type { SimActivityFrame } from "./sim-activity.contracts"

/** The channel every change of the simulator goes out on. */
export const SIM_ACTIVITY_CHANNEL = "sim-activity"

/** The stream of one account. Every account of the simulator sees the same shops, so each gets every frame. */
export const simActivityTopic = (principalId: string): RealtimeTopic<SimActivityFrame> => ({
    channel: SIM_ACTIVITY_CHANNEL,
    owner: principalId,
})
