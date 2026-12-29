import { Controller, Headers, Sse, type MessageEvent } from "@nestjs/common"
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiProduces } from "@nestjs/swagger"
import type { Observable } from "rxjs"
import { CurrentPrincipal } from "@modules/domain/identity"
import type { Principal } from "@modules/platform/cqrs"
import { InjectRealtimeHub, type RealtimeHub } from "@modules/platform/realtime"
import { simActivityTopic } from "@modules/platform/sim-activity"
import { ControlApi } from "@modules/platform/simulation"

@Controller("_sim")
@ControlApi()
@ApiBearerAuth()
/** What changes in the simulator, as it happens. */
export class SimActivityController {
    constructor(@InjectRealtimeHub() private readonly hub: RealtimeHub) {}

    /** Follows the simulator; `Last-Event-ID` brings what a lost connection missed. */
    @Sse("stream")
    @ApiOperation({ operationId: "control.stream" })
    @ApiProduces("text/event-stream")
    @ApiOkResponse({ description: "Frames that say what changed; the reads hold what it is.", type: String })
    stream(
        @CurrentPrincipal() principal: Principal,
        @Headers("last-event-id") lastEventId?: string,
    ): Observable<MessageEvent> {
        return this.hub.stream(simActivityTopic(principal.id), { after: lastEventId })
    }
}
