import { Module } from "@nestjs/common"
import { ListScenariosHandler } from "./application/list-scenarios.handler"
import { PlayScenarioHandler } from "./application/play-scenario.handler"
import { ListScenarioRunsHandler } from "./application/list-scenario-runs.handler"
import { ReadScenarioRunHandler } from "./application/read-scenario-run.handler"
import { StopScenarioRunHandler } from "./application/stop-scenario-run.handler"
import { ConfigurableModuleClass } from "./scenarios.module-definition"

@Module({
    providers: [
        ListScenariosHandler,
        PlayScenarioHandler,
        ListScenarioRunsHandler,
        ReadScenarioRunHandler,
        StopScenarioRunHandler,
    ],
})
/** The application handlers of the demo stories. */
export class ScenariosFeatureModule extends ConfigurableModuleClass {}
