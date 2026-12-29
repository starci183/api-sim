import { Module, type DynamicModule } from "@nestjs/common"
import { MemoryRealtimeHub } from "./memory-realtime-hub.service"
import { REALTIME_HUB } from "./realtime.decorators"
import { ConfigurableModuleClass, OPTIONS_TYPE } from "./realtime.module-definition"

@Module({})
/** Provides the RealtimeHub port. The simulation lives in one process, so the hub does too. */
export class RealtimeModule extends ConfigurableModuleClass {
    /** Registers the capability once per app. */
    static register(options: typeof OPTIONS_TYPE): DynamicModule {
        const base = super.register(options)
        return {
            ...base,
            providers: [...(base.providers ?? []), { provide: REALTIME_HUB, useClass: MemoryRealtimeHub }],
            exports: [REALTIME_HUB],
        }
    }
}
