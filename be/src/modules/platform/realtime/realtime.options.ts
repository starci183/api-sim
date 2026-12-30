import type { Secret } from "@modules/platform/config"

/** The Redis hub: where it is, its password, database and the prefix of its channel and keys. */
export interface RedisRealtimeOptions {
    /** The hub chosen. */
    readonly hub: "redis"
    /** `redis://host:port`; it may hold credentials, so it is a secret. */
    readonly url: Secret
    /** The password of the server, apart from the URL; none for a server that asks for none. */
    readonly password?: Secret | undefined
    /** The number of the database. */
    readonly db: number
    /** What every key and channel begins with. */
    readonly prefix: string
}

/** The hub of one process. */
export interface MemoryRealtimeOptions {
    /** The hub chosen. */
    readonly hub: "memory"
}

/** Which hub carries the frames, and how it is reached. */
export type RealtimeConfig = RedisRealtimeOptions | MemoryRealtimeOptions
