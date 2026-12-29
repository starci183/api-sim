import type { DynamicModule, Type } from "@nestjs/common"
import { SimActivitySseModule } from "@features/realtime/sim-activity"

/** The push channels of the app. */
export const realtimeModules = (): Array<Type<unknown> | DynamicModule> => [SimActivitySseModule.register({})]
