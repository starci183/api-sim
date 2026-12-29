import { Module, type DynamicModule } from "@nestjs/common"
import { SIM_ACTIVITY } from "./sim-activity.decorators"
import { ConfigurableModuleClass, OPTIONS_TYPE } from "./sim-activity.module-definition"
import { SimActivityService } from "./sim-activity.service"

@Module({})
/** Provides the publisher of what changes in the simulator; it needs the hub of the realtime capability. */
export class SimActivityModule extends ConfigurableModuleClass {
    /** Registers the capability once per app. */
    static register(options: typeof OPTIONS_TYPE): DynamicModule {
        const base = super.register(options)
        return {
            ...base,
            providers: [...(base.providers ?? []), { provide: SIM_ACTIVITY, useClass: SimActivityService }],
            exports: [SIM_ACTIVITY],
        }
    }
}
