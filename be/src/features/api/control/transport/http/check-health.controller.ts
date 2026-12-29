import { Controller, Get } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiDefaultResponse, ApiExtension, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { Public, PublicReason } from "@modules/domain/identity"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi, type ControlViewService } from "@modules/platform/simulation"
import { CheckHealthQuery } from "../../application/check-health.query"
import { ErrorResponse } from "./dto/error.response"
import { HealthResponse } from "./dto/health.response"

type SimulationHealth = Awaited<ReturnType<ControlViewService["health"]>>

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
/** Answers once the simulator serves. */
export class CheckHealthController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** Answers once the simulator serves. */
    @Get("health")
    @ApiOperation({ operationId: "control.checkHealth", security: [] })
    @ApiExtension("x-public-reason", "health")
    @Public({ reason: PublicReason.Health })
    @ApiOkResponse({ type: HealthResponse })
    checkHealth(): Promise<SimulationHealth> {
        return this.queryBus.execute(new CheckHealthQuery({ request: {} }))
    }
}
