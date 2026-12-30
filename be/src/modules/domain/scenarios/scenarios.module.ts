import { Module, type DynamicModule } from "@nestjs/common"
import { SCENARIO_BOOKS } from "./scenario-books.decorators"
import { ScenarioPlayerService } from "./scenario-player.service"
import { SCENARIOS } from "./scenarios.decorators"
import { ConfigurableModuleClass, OPTIONS_TYPE } from "./scenarios.module-definition"
import { ScenariosService } from "./scenarios.service"

@Module({})
/** Demo stories, played at the simulated vendors as a person would play them. */
export class ScenariosModule extends ConfigurableModuleClass {
    /** Registers the capability once per app. */
    static register(options: typeof OPTIONS_TYPE): DynamicModule {
        const base = super.register(options)
        return {
            ...base,
            providers: [
                ...(base.providers ?? []),
                { provide: SCENARIO_BOOKS, useValue: options.books },
                ScenarioPlayerService,
                ScenariosService,
                { provide: SCENARIOS, useExisting: ScenariosService },
            ],
            exports: [SCENARIOS],
        }
    }
}
