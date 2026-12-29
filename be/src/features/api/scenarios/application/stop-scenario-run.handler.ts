import { CommandHandler } from "@nestjs/cqrs"
import { InjectScenariosService, type ScenarioRunView, type ScenariosService } from "@modules/domain/scenarios"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { StopScenarioRunCommand } from "./stop-scenario-run.command"

@CommandHandler(StopScenarioRunCommand)
/** Stops a run where it is. */
export class StopScenarioRunHandler extends ICQRSHandler<StopScenarioRunCommand, ScenarioRunView> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectScenariosService() private readonly scenarios: ScenariosService,
    ) {
        super(logger)
    }

    protected override process(command: StopScenarioRunCommand): Promise<ScenarioRunView> {
        return this.scenarios.stop(command.params.request.run)
    }
}
