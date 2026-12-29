import { Controller, Headers, Query, Sse, type MessageEvent } from "@nestjs/common"
import { ApiBearerAuth, ApiDefaultResponse, ApiHeader, ApiOkResponse, ApiOperation, ApiProduces } from "@nestjs/swagger"
import type { Observable } from "rxjs"
import { CurrentPrincipal } from "@modules/domain/identity"
import type { Principal } from "@modules/platform/cqrs"
import { InjectRealtimeHub, type RealtimeHub } from "@modules/platform/realtime"
import { simActivityTopic } from "@modules/platform/sim-activity"
import { ControlApi } from "@modules/platform/simulation"
import { ActivityStreamRequest } from "./dto/activity-stream.request"
import { ErrorResponse } from "./dto/error.response"

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** What changes in the simulator, as it happens. */
export class SimActivityController {
    constructor(@InjectRealtimeHub() private readonly hub: RealtimeHub) {}

    /** Follows the simulator, or one shop of it; `Last-Event-ID` brings what a lost connection missed. */
    @Sse("stream")
    @ApiOperation({ operationId: "control.stream" })
    @ApiProduces("text/event-stream")
    @ApiHeader({ name: "last-event-id", required: false })
    @ApiOkResponse({
        description: "Frames that say what changed; the reads hold what it is.",
        schema: { type: "string" },
    })
    stream(
        @CurrentPrincipal() principal: Principal,
        @Query() query: ActivityStreamRequest,
        @Headers("last-event-id") lastEventId?: string,
    ): Observable<MessageEvent> {
        return this.hub.stream(simActivityTopic(principal.id, query.only), { after: lastEventId })
    }
}
