import { Injectable } from "@nestjs/common"
import { InjectRealtimeHub, type RealtimeHub } from "@modules/platform/realtime"
import type { SimActivityFrame } from "./sim-activity.contracts"
import { SIM_ACTIVITY_CHANNEL, simActivityPart } from "./sim-activity.policy"

@Injectable()
/** The one place a change of the simulator is told from; call it after the change stands, so a read finds it. */
export class SimActivityService {
    constructor(@InjectRealtimeHub() private readonly hub: RealtimeHub) {}

    /** Tells every account that follows the simulator what changed. */
    publish(frame: SimActivityFrame): void {
        this.hub.publishToAll(SIM_ACTIVITY_CHANNEL, frame, simActivityPart(frame))
    }
}
