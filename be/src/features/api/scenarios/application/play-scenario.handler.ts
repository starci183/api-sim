import { CommandHandler } from "@nestjs/cqrs"
import { InjectScenariosService, type ScenarioRunView, type ScenariosService } from "@modules/domain/scenarios"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { PlayScenarioCommand } from "./play-scenario.command"

@CommandHandler(PlayScenarioCommand)
/** Plays a story at a shop. */
export class PlayScenarioHandler extends ICQRSHandler<PlayScenarioCommand, ScenarioRunView> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectScenariosService() private readonly scenarios: ScenariosService,
    ) {
        super(logger)
    }

    protected override process(command: PlayScenarioCommand): Promise<ScenarioRunView> {
        return this.scenarios.start(command.params.request)
    }
}
