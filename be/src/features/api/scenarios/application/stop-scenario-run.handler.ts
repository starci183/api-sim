import { CommandHandler } from "@nestjs/cqrs"
import { InjectScenariosService, type ScenarioRunView, type ScenariosService } from "@modules/domain/scenarios"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { InjectControlAccessService, type ControlAccessService } from "@modules/platform/simulation"
import { StopScenarioRunCommand } from "./stop-scenario-run.command"

@CommandHandler(StopScenarioRunCommand)
/** Stops a run where it is. */
export class StopScenarioRunHandler extends ICQRSHandler<StopScenarioRunCommand, ScenarioRunView> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectScenariosService() private readonly scenarios: ScenariosService,
        @InjectControlAccessService() private readonly access: ControlAccessService,
    ) {
        super(logger)
    }

    protected override process(command: StopScenarioRunCommand): Promise<ScenarioRunView> {
        const { run, caller } = command.params.request
        return this.scenarios.stop(run, (shop) => this.access.isOpenTo(shop, caller))
    }
}
