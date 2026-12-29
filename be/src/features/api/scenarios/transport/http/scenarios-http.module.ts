import { Module } from "@nestjs/common"
import { ScenariosFeatureModule } from "../../scenarios.module"
import { ListScenariosController } from "./list-scenarios.controller"
import { PlayScenarioController } from "./play-scenario.controller"
import { ListScenarioRunsController } from "./list-scenario-runs.controller"
import { ReadScenarioRunController } from "./read-scenario-run.controller"
import { StopScenarioRunController } from "./stop-scenario-run.controller"
import { ConfigurableModuleClass } from "./scenarios-http.module-definition"

@Module({
    imports: [ScenariosFeatureModule.register({})],
    controllers: [
        ListScenariosController,
        PlayScenarioController,
        ListScenarioRunsController,
        ReadScenarioRunController,
        StopScenarioRunController,
    ],
})
/** The HTTP doors of the demo stories, under `/_sim/scenarios`. */
export class ScenariosHttpModule extends ConfigurableModuleClass {}
