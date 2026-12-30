import { Module, type DynamicModule, type Provider } from "@nestjs/common"
import { MemoryRealtimeHub } from "./memory-realtime-hub.service"
import { REALTIME_HUB, REALTIME_REDIS } from "./realtime.decorators"
import { ConfigurableModuleClass, OPTIONS_TYPE } from "./realtime.module-definition"
import type { RealtimeConfig } from "./realtime.options"
import { openRealtimeRedis } from "./realtime-redis.client"
import { RedisRealtimeHub } from "./redis-realtime-hub.service"

/** The hub the options chose, with the connections it needs. */
const hubProvidersOf = (options: RealtimeConfig): Array<Provider> =>
    options.hub === "memory"
        ? [{ provide: REALTIME_HUB, useClass: MemoryRealtimeHub }]
        : [
              { provide: REALTIME_REDIS, useFactory: () => openRealtimeRedis(options) },
              { provide: REALTIME_HUB, useClass: RedisRealtimeHub },
          ]

@Module({})
/** Provides the RealtimeHub port on the hub `REALTIME_HUB` selects: Redis, so that a push crosses replicas, or memory. */
export class RealtimeModule extends ConfigurableModuleClass {
    /** Registers the capability once per app. */
    static register(options: typeof OPTIONS_TYPE): DynamicModule {
        const base = super.register(options)
        return {
            ...base,
            providers: [...(base.providers ?? []), ...hubProvidersOf(options)],
            exports: [REALTIME_HUB],
        }
    }
}
