import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import type { RealtimeRedisClient } from "./realtime-redis.client"
import type { RealtimeHub } from "./realtime.port"

/** Token of the RealtimeHub port. */
export const REALTIME_HUB: unique symbol = Symbol("platform.realtime.hub")

/** Token of the connections of the Redis hub. */
export const REALTIME_REDIS: unique symbol = Symbol("platform.realtime.redis")

/** Injects the hub. Parameter type: RealtimeHub. */
export const InjectRealtimeHub = (): TypedParameterDecorator<RealtimeHub> => injector<RealtimeHub>(REALTIME_HUB)

/** Injects the connections of the Redis hub. Parameter type: RealtimeRedisClient. */
export const InjectRealtimeRedis = (): TypedParameterDecorator<RealtimeRedisClient> =>
    injector<RealtimeRedisClient>(REALTIME_REDIS)
