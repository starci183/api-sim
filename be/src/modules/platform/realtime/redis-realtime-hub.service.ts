import { Injectable, type MessageEvent, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common"
import { Observable, type Subscriber } from "rxjs"
import { InjectIds, type Ids } from "@modules/platform/ids"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { InjectTimer, type CancelTimer, type Timer } from "@modules/platform/retry"
import type { FramePart, RealtimeTopic, StreamStart } from "./realtime.contracts"
import { InjectRealtimeRedis } from "./realtime.decorators"
import { HEARTBEAT_MS, holderOf, idOf, memberOf, MOST_CLIENTS, placeAfter, RETRY_MS } from "./realtime-frame.policy"
import { RealtimeLogEvent } from "./realtime.log-events"
import { topicKey, type RealtimeRedisClient } from "./realtime-redis.client"
import type { RealtimeHub } from "./realtime.port"

/** How many publishes may wait for a server that is away; one more is dropped, and clients are told to read again. */
const MOST_WAITING = 1000

/** The place a stream gets that could not be set up: an id of no run, so that a client that comes back is sent all. */
const UNPLACED = idOf("0", 0)

/** One open stream. */
interface Client {
    readonly sink: Subscriber<MessageEvent>
    readonly after: string | undefined
    /** The place of the last frame it got; none until its topic is set up. */
    cursor: number | null
    /** It has had its first heartbeat. */
    greeted: boolean
    /** Greeted while the server was away: ended once it can be placed, so that it comes back and reads again. */
    unplaced: boolean
}

/** A topic somebody on this replica follows. */
interface Followed {
    readonly channel: string
    readonly member: string
    run: string | null
    readonly clients: Set<Client>
    reading: boolean
    again: boolean
}

@Injectable()
/**
 * The hub of an app whose pushes cross replicas: a capped stream for each topic in Redis, written by whichever replica
 * publishes and read by each replica that follows it. When the server is away the streams stay open and go on from their
 * place once it is back.
 */
export class RedisRealtimeHub implements RealtimeHub, OnModuleInit, OnModuleDestroy {
    private readonly topics = new Map<string, Followed>()
    /** The open streams of each owner on this replica, the oldest first. */
    private readonly held = new Map<string, Set<Subscriber<MessageEvent>>>()
    private heartbeat: CancelTimer | null = null
    private waiting = 0
    /** A publish was lost while the server was away; said once it is back. */
    private missed = false

    constructor(
        @InjectRealtimeRedis() private readonly redis: RealtimeRedisClient,
        @InjectTimer() private readonly timer: Timer,
        @InjectIds() private readonly ids: Ids,
        @InjectLogger() private readonly logger: Logger,
    ) {}

    /** Listens for the wakes of the other replicas. */
    onModuleInit(): void {
        this.redis.listen({
            wake: (key) => void this.read(this.topics.get(key)),
            reread: () => this.endAll(),
            lost: () => this.logger.warn(RealtimeLogEvent.HubLost, {}),
            back: () => this.resume(),
        })
    }

    /** Follows a topic: a heartbeat once it is set up, then what the client missed, then each frame as it comes. */
    stream<Frame extends object>(topic: RealtimeTopic<Frame>, { after }: StreamStart = {}): Observable<MessageEvent> {
        return new Observable<MessageEvent>((sink) => {
            const followed = this.follow(topic)
            const client: Client = { sink, after, cursor: null, greeted: false, unplaced: false }
            followed.clients.add(client)
            this.hold(topic, sink)
            this.heartbeat ??= this.beatLater()
            // At once when nothing can be set up, so that the reader is not left without an answer.
            if (this.redis.isDown()) this.greetUnplaced(client)
            void this.place(followed, client)
            return () => {
                this.leave(topic, followed, client)
            }
        })
    }

    /** Hands a frame to Redis and answers at once; what cannot be sent is logged and costs the caller nothing. */
    publishToAll(channel: string, frame: object, part: FramePart): void {
        if (this.waiting >= MOST_WAITING) return this.lose(undefined)
        this.waiting += 1
        void this.redis
            .publish(channel, frame, part)
            .catch((cause: unknown) => this.lose(cause))
            .finally(() => {
                this.waiting -= 1
            })
    }

    /** Ends every stream, for an open one would keep the server from closing, then the connections. */
    async onModuleDestroy(): Promise<void> {
        this.endAll()
        this.heartbeat?.()
        this.heartbeat = null
        await this.redis.close()
    }

    private follow(topic: RealtimeTopic<object>): Followed {
        const ref = { channel: topic.channel, member: memberOf(topic) }
        const known = this.topics.get(topicKey(ref))
        const followed = known ?? { ...ref, run: null, clients: new Set<Client>(), reading: false, again: false }
        this.topics.set(topicKey(ref), followed)
        return followed
    }

    private async place(followed: Followed, client: Client): Promise<void> {
        try {
            await this.redis.listening()
            const { run, last } = await this.redis.register(followed, this.ids.next())
            this.adopt(followed, run)
            if (client.unplaced) return client.sink.complete()
            client.cursor = client.after === undefined ? last : placeAfter(run, client.after)
            await this.read(followed)
        } catch (cause) {
            this.logger.error(RealtimeLogEvent.FollowFailed, cause, { channel: followed.channel })
            client.sink.complete()
        }
    }

    /** A topic that was set up anew lost what it held: its clients come back and read their state again. */
    private adopt(followed: Followed, run: string): void {
        const earlier = followed.run
        followed.run = run
        if (earlier === null || earlier === run) return
        for (const client of followed.clients) if (client.cursor !== null) client.sink.complete()
    }

    /** Sends every placed client of a topic what stands after its place; one read at a time, so nothing doubles. */
    private async read(followed: Followed | undefined): Promise<void> {
        if (followed === undefined) return
        followed.again = true
        if (followed.reading) return
        followed.reading = true
        try {
            await this.drain(followed)
        } catch (cause) {
            // The clients keep their place: the next wake or beat reads from there.
            this.logger.error(RealtimeLogEvent.FollowFailed, cause, { channel: followed.channel })
        } finally {
            followed.reading = false
        }
    }

    /** Reads again for as long as a wake came while it was reading. */
    private async drain(followed: Followed): Promise<void> {
        followed.again = false
        await this.readOnce(followed)
        if (followed.again) await this.drain(followed)
    }

    private async readOnce(followed: Followed): Promise<void> {
        const placed = [...followed.clients].filter(({ cursor }) => cursor !== null)
        const run = followed.run
        if (placed.length === 0 || run === null) return
        const frames = await this.redis.read(followed, Math.min(...placed.map(({ cursor }) => cursor ?? 0)))
        for (const client of placed) this.send(client, run, frames)
    }

    private send(client: Client, run: string, frames: Awaited<ReturnType<RealtimeRedisClient["read"]>>): void {
        const after = client.cursor ?? 0
        const owed = frames.filter(({ place }) => place > after)
        if (!client.greeted) {
            client.greeted = true
            // Its id lets a client resume that never got a frame.
            const id = owed.length > 0 && client.after !== undefined ? client.after : idOf(run, after)
            client.sink.next({ type: "heartbeat", id, retry: RETRY_MS, data: {} })
        }
        for (const { place, frame } of owed) {
            client.cursor = place
            client.sink.next({ id: idOf(run, place), data: frame })
        }
    }

    private greetUnplaced(client: Client): void {
        client.greeted = true
        client.unplaced = true
        client.sink.next({ type: "heartbeat", id: client.after ?? UNPLACED, retry: RETRY_MS, data: {} })
    }

    private lose(cause: unknown): void {
        this.logger.error(RealtimeLogEvent.PublishLost, cause)
        if (this.redis.isDown()) {
            this.missed = true
            return
        }
        void this.announce()
    }

    private async announce(): Promise<void> {
        this.missed = false
        try {
            await this.redis.announceReread()
        } catch (cause) {
            this.missed = true
            this.logger.error(RealtimeLogEvent.PublishLost, cause)
        }
    }

    /** After a lost connection: each followed topic is kept again and read from where its clients stand. */
    private resume(): void {
        this.logger.info(RealtimeLogEvent.HubBack)
        if (this.missed) void this.announce()
        for (const followed of this.topics.values()) void this.renew(followed)
    }

    private async renew(followed: Followed): Promise<void> {
        try {
            const { run } = await this.redis.register(followed, this.ids.next())
            this.adopt(followed, run)
            await this.read(followed)
        } catch (cause) {
            this.logger.error(RealtimeLogEvent.FollowFailed, cause, { channel: followed.channel })
        }
    }

    private endAll(): void {
        for (const { clients } of this.topics.values()) for (const { sink } of clients) sink.complete()
    }

    private hold(topic: RealtimeTopic<object>, sink: Subscriber<MessageEvent>): void {
        const [oldest, ...others] = this.held.get(holderOf(topic)) ?? []
        if (others.length + 1 >= MOST_CLIENTS) oldest?.complete()
        this.held.set(holderOf(topic), (this.held.get(holderOf(topic)) ?? new Set()).add(sink))
    }

    private leave(topic: RealtimeTopic<object>, followed: Followed, client: Client): void {
        const held = this.held.get(holderOf(topic))
        held?.delete(client.sink)
        if (held?.size === 0) this.held.delete(holderOf(topic))
        followed.clients.delete(client)
        const key = topicKey(followed)
        if (followed.clients.size > 0 || this.topics.get(key) !== followed) return
        this.topics.delete(key)
        // Its time in Redis starts now: for that long a lost connection resumes.
        if (!this.redis.isDown()) void this.renew(followed)
    }

    private beatLater(): CancelTimer {
        return this.timer.schedule(() => {
            for (const followed of this.topics.values()) {
                for (const { sink, greeted, unplaced, after, cursor } of followed.clients) {
                    if (!greeted) continue
                    const id = unplaced ? (after ?? UNPLACED) : idOf(followed.run ?? "0", cursor ?? 0)
                    sink.next({ type: "heartbeat", id, data: {} })
                }
                // Keeps the topic registered, and reads what a wake that got lost would have brought.
                if (!this.redis.isDown()) void this.renew(followed)
            }
            if (this.missed && !this.redis.isDown()) void this.announce()
            this.heartbeat = this.topics.size > 0 ? this.beatLater() : null
        }, HEARTBEAT_MS)
    }
}
