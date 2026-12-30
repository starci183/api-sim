import type { EnvSource } from "@modules/platform/config"
import { REDIS_DEFAULT_PREFIX } from "./realtime.contracts"
import type { RealtimeConfig, RedisRealtimeOptions } from "./realtime.options"

/** The hubs this app can run. */
const HUBS = ["memory", "redis"] as const

/** The Redis hub: its URL, the password that stands in a secret file, its database and the prefix of its keys. */
const redisConfigOf = (env: EnvSource): RedisRealtimeOptions => ({
    hub: "redis",
    url: env.secret("REALTIME_REDIS_URL"),
    password: env.has("REALTIME_REDIS_PASSWORD") ? env.secret("REALTIME_REDIS_PASSWORD") : undefined,
    db: env.int("REALTIME_REDIS_DB", 0),
    prefix: env.optional("REALTIME_REDIS_PREFIX") ?? REDIS_DEFAULT_PREFIX,
})

/**
 * Reads the hub from `REALTIME_HUB`; when it is not declared it is `redis`. The in-process `memory` hub is never a
 * default, so a scaled deploy cannot fall back to it unseen: it serves one process, or tests, and only where declared.
 */
export const parseRealtimeConfig = (env: EnvSource): RealtimeConfig => {
    const hub = env.has("REALTIME_HUB") ? env.enum("REALTIME_HUB", HUBS) : "redis"
    return hub === "redis" ? redisConfigOf(env) : { hub }
}
