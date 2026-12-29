import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { InjectControlViewService, type ControlViewService } from "@modules/platform/simulation"
import { CheckHealthQuery } from "./check-health.query"

type SimulationHealth = Awaited<ReturnType<ControlViewService["health"]>>

@QueryHandler(CheckHealthQuery)
/** Asks whether the simulator answers. */
export class CheckHealthHandler extends ICQRSHandler<CheckHealthQuery, SimulationHealth> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlViewService() private readonly view: ControlViewService,
    ) {
        super(logger)
    }

    protected override process(): Promise<SimulationHealth> {
        return this.view.health()
    }
}
