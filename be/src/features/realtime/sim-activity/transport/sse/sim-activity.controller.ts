import { Controller, Headers, Query, Sse, type MessageEvent } from "@nestjs/common"
import {
    ApiBearerAuth,
    ApiDefaultResponse,
    ApiHeader,
    ApiOkResponse,
    ApiOperation,
    ApiProduces,
    ApiProperty,
    ApiPropertyOptional,
} from "@nestjs/swagger"
import { IsOptional, IsString, MaxLength } from "class-validator"
import type { Observable } from "rxjs"
import { CurrentPrincipal } from "@modules/domain/identity"
import type { Principal } from "@modules/platform/cqrs"
import { InjectRealtimeHub, type RealtimeHub } from "@modules/platform/realtime"
import { simActivityTopic } from "@modules/platform/sim-activity"
import { ControlApi, KeyDoor } from "@modules/platform/simulation"

const ID_MAX = 60

/** Which shops to tell of. */
class ActivityStreamRequest {
    /** Only this shop and what concerns every shop, so that the stream tells nothing of another; all when absent. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly only?: string
}

/** The one error body every operation answers as `default`: its machine code and its message. */
class ErrorResponse {
    /** The machine code of the failure, stable across releases. */
    @ApiProperty() readonly code!: string
    /** The failure in words, from the messages catalog. */
    @ApiProperty() readonly message!: string
}

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** What changes in the simulator, as it happens. */
export class SimActivityController {
    constructor(@InjectRealtimeHub() private readonly hub: RealtimeHub) {}

    /** Follows the simulator, or one shop of it; `Last-Event-ID` brings what a lost connection missed. */
    @Sse("stream")
    @KeyDoor("only")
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
