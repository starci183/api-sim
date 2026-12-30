import { Redis, type RedisOptions } from "ioredis"
import { isRecord, readJson } from "@modules/platform/primitives"
import type { FramePart } from "./realtime.contracts"
import { KEPT_FOR_MS, KEPT_FRAMES } from "./realtime-frame.policy"
import type { RedisRealtimeOptions } from "./realtime.options"

/**
 * Registers a topic, or keeps it: for KEPT_FOR_MS it stands in the channel's registry, its run and place with it.
 * KEYS: registry, meta, frames. ARGV: member, ttl, a run for a topic that is new.
 */
const REGISTER_SCRIPT = `
local time = redis.call('TIME')
local now = time[1] * 1000 + math.floor(time[2] / 1000)
redis.call('ZADD', KEYS[1], now + tonumber(ARGV[2]), ARGV[1])
redis.call('HSETNX', KEYS[2], 'run', ARGV[3])
redis.call('HSETNX', KEYS[2], 'last', 0)
redis.call('PEXPIRE', KEYS[1], ARGV[2])
redis.call('PEXPIRE', KEYS[2], ARGV[2])
redis.call('PEXPIRE', KEYS[3], ARGV[2])
return { redis.call('HGET', KEYS[2], 'run'), redis.call('HGET', KEYS[2], 'last') }
`

/**
 * Appends a frame to the capped stream of every registered topic of a channel that takes it, each with a place of its own
 * that counts up by one, and wakes the replicas that follow it. One script, so that the order is the same everywhere.
 * KEYS: registry. ARGV: base of the keys, frame, part ("every", "none" or "only"), the part named, frames kept, wake channel.
 */
const PUBLISH_SCRIPT = `
local time = redis.call('TIME')
local now = time[1] * 1000 + math.floor(time[2] / 1000)
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now)
for _, member in ipairs(redis.call('ZRANGE', KEYS[1], 0, -1)) do
    local part = cjson.decode(member)[2]
    if part == nil or ARGV[3] == 'every' or (ARGV[3] == 'only' and ARGV[4] == part) then
        local meta = ARGV[1] .. member .. ':meta'
        local left = redis.call('PTTL', meta)
        if left > 0 then
            local stream = ARGV[1] .. member .. ':frames'
            local place = redis.call('HINCRBY', meta, 'last', 1)
            redis.call('XADD', stream, 'MAXLEN', ARGV[5], place .. '-0', 'frame', ARGV[2])
            redis.call('PEXPIRE', stream, left)
            redis.call('PUBLISH', ARGV[6], ARGV[1] .. member)
        end
    end
end
return 1
`

/** What a replica says on the wake channel when a frame of its own was lost: every client reads its state again. */
const REREAD = "reread"

/** Where a topic stands. */
export interface TopicStand {
    /** New for each time the topic is set up, so an id of an earlier one is known to be one. */
    readonly run: string
    /** The place of its newest frame. */
    readonly last: number
}

/** A frame with its place in the order of its topic. */
export interface PlacedFrame {
    /** Where it stands in the order of its topic. */
    readonly place: number
    /** What was published. */
    readonly frame: object
}

/** A topic as the client keys it: its channel and the member of that channel. */
export interface TopicRef {
    /** The channel of the topic. */
    readonly channel: string
    /** The owner and part, as the channel names them. */
    readonly member: string
}

/** What the hub hears of its Redis. */
export interface RealtimeRedisHandlers {
    /** A followed topic has frames to read; named as `topicKey` names it. */
    wake(topicKey: string): void
    /** A frame somewhere was lost: what a client holds may be old. */
    reread(): void
    /** The connection is gone. */
    lost(): void
    /** It stands again, the listener subscribed. */
    back(): void
}

/** The name the hub and the wake messages use for a topic. */
export const topicKey = ({ channel, member }: TopicRef): string => `${channel}:${member}`

/** The connections of the Redis hub: one for the commands, one that only listens. */
export class RealtimeRedisClient {
    /** The connections that closed and are not ready again. */
    private readonly away = new Set<Redis>()
    private closing = false
    private subscribed: Promise<unknown> = Promise.resolve()

    constructor(
        private readonly commands: Redis,
        private readonly listener: Redis,
        private readonly prefix: string,
    ) {}

    /** Whether the server is away now, as far as the connections know. */
    isDown(): boolean {
        return this.away.size > 0
    }

    /** Subscribes to the wake channel and tells the hub what happens to the connections. */
    listen(handlers: RealtimeRedisHandlers): void {
        const heard = (_channel: string, message: string): void => {
            if (message === REREAD) return handlers.reread()
            handlers.wake(message.slice(this.prefix.length + 1))
        }
        const lost = (connection: Redis): void => {
            if (this.closing) return
            const wasUp = !this.isDown()
            this.away.add(connection)
            if (wasUp) handlers.lost()
        }
        const subscribe = (subscribedThen?: () => void): void => {
            this.subscribed = this.listener.subscribe(this.wakeChannel())
            void this.subscribed.then(subscribedThen, () => lost(this.listener))
        }
        // Back means both connections: until the listener hears again, a wake would be missed.
        const ready = (connection: Redis): void => {
            if (this.away.delete(connection) && !this.isDown()) subscribe(() => handlers.back())
        }
        this.listener.on("message", heard)
        for (const connection of [this.commands, this.listener]) {
            connection.on("error", () => lost(connection))
            connection.on("close", () => lost(connection))
            connection.on("ready", () => ready(connection))
        }
        subscribe()
    }

    /** Resolves once the listener hears the wake channel: from then on no wake is missed. */
    async listening(): Promise<void> {
        await this.subscribed
    }

    /** Sets a topic up, or keeps it, and answers where it stands. */
    async register(ref: TopicRef, run: string): Promise<TopicStand> {
        const [base, registry] = [this.keyOf(ref), this.registryOf(ref.channel)]
        const reply = await this.commands.eval(
            REGISTER_SCRIPT,
            3,
            registry,
            `${base}:meta`,
            `${base}:frames`,
            ref.member,
            KEPT_FOR_MS,
            run,
        )
        const [standing, last] = Array.isArray(reply) ? reply.map(String) : []
        return { run: standing ?? run, last: Number(last ?? 0) }
    }

    /** Sends a frame to every registered topic of a channel that takes it. */
    async publish(channel: string, frame: object, part: FramePart): Promise<void> {
        const only = part.reach === "only" ? part.only : ""
        await this.commands.eval(
            PUBLISH_SCRIPT,
            1,
            this.registryOf(channel),
            `${this.prefix}:${channel}:`,
            JSON.stringify(frame),
            part.reach,
            only,
            KEPT_FRAMES,
            this.wakeChannel(),
        )
    }

    /** The frames of a topic after a place, the oldest first. */
    async read(ref: TopicRef, after: number): Promise<ReadonlyArray<PlacedFrame>> {
        const entries = await this.commands.xrange(`${this.keyOf(ref)}:frames`, String(after + 1), "+")
        return entries.flatMap(([id, [, text = ""]]) => {
            const frame = readJson(text)
            return isRecord(frame) ? [{ place: Number(id.split("-")[0]), frame }] : []
        })
    }

    /** Tells every replica that a frame was lost. */
    async announceReread(): Promise<void> {
        await this.commands.publish(this.wakeChannel(), REREAD)
    }

    /** Ends both connections; what still waits to be sent goes first while the server answers. */
    async close(): Promise<void> {
        this.closing = true
        this.listener.disconnect()
        if (this.isDown()) return this.commands.disconnect()
        await this.commands.quit()
    }

    private keyOf(ref: TopicRef): string {
        return `${this.prefix}:${topicKey(ref)}`
    }

    private registryOf(channel: string): string {
        return `${this.prefix}:${channel}:topics`
    }

    private wakeChannel(): string {
        return `${this.prefix}:wake`
    }
}

/**
 * The client of the declared Redis. A command waits for a server that is away instead of failing (`maxRetriesPerRequest:
 * null`); the hub bounds how many publishes wait.
 */
export const openRealtimeRedis = ({ url, password, db, prefix }: RedisRealtimeOptions): RealtimeRedisClient => {
    const options: RedisOptions = {
        db,
        maxRetriesPerRequest: null,
        ...(password === undefined ? {} : { password: password.reveal() }),
    }
    return new RealtimeRedisClient(new Redis(url.reveal(), options), new Redis(url.reveal(), options), prefix)
}
