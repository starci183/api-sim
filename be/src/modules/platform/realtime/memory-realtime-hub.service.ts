import { Injectable, type MessageEvent, type OnModuleDestroy } from "@nestjs/common"
import { Observable, type Subscriber } from "rxjs"
import { InjectIds, type Ids } from "@modules/platform/ids"
import { InjectTimer, type CancelTimer, type Timer } from "@modules/platform/retry"
import type { RealtimeTopic, StreamStart } from "./realtime.contracts"
import type { RealtimeHub } from "./realtime.port"

/** How many frames a topic keeps for a client that comes back. */
const KEPT_FRAMES = 500
/** How many streams one owner may hold open; one more ends the oldest. */
const MOST_CLIENTS = 50
/** How long a topic nobody follows is kept, so that a lost connection resumes. */
const KEPT_FOR_MS = 300_000
/** Shorter than the idle limit of a proxy in front of the API. */
const HEARTBEAT_MS = 15_000
/** What a client waits before its first try to come back. */
const RETRY_MS = 1000

/** A frame with its place in the order of the hub. */
interface Kept {
    readonly place: number
    readonly frame: object
}

/** A topic somebody follows, or followed a short while ago. */
interface Followed {
    readonly channel: string
    readonly clients: Set<Subscriber<MessageEvent>>
    kept: ReadonlyArray<Kept>
    forget: CancelTimer | null
}

const keyOf = ({ channel, owner }: RealtimeTopic<object>): string => JSON.stringify([channel, owner])

@Injectable()
/** The hub of an app that runs as one process: the topics, the frames they keep and their clients, all in memory. */
export class MemoryRealtimeHub implements RealtimeHub, OnModuleDestroy {
    /** New at each start, so an id of an earlier run is known to be one. */
    private readonly run: string
    private readonly topics = new Map<string, Followed>()
    private last = 0
    private heartbeat: CancelTimer | null = null

    constructor(
        @InjectTimer() private readonly timer: Timer,
        @InjectIds() ids: Ids,
    ) {
        this.run = ids.next()
    }

    /** Follows a topic: a heartbeat at once, then what the client missed, then each frame as it comes. */
    stream<Frame extends object>(topic: RealtimeTopic<Frame>, { after }: StreamStart = {}): Observable<MessageEvent> {
        return new Observable<MessageEvent>((client) => {
            const followed = this.follow(topic)
            const missed = after === undefined ? [] : this.missedAfter(followed, after)
            // At once, so that a proxy passes the headers on; its id lets a client resume that never got a frame.
            const start = missed.length > 0 && after !== undefined ? after : this.idOf(this.last)
            client.next({ type: "heartbeat", id: start, retry: RETRY_MS, data: {} })
            for (const { place, frame } of missed) client.next({ id: this.idOf(place), data: frame })
            const [oldest] = followed.clients
            if (followed.clients.size >= MOST_CLIENTS) oldest?.complete()
            followed.clients.add(client)
            this.heartbeat ??= this.beatLater()
            return () => {
                this.leave(topic, followed, client)
            }
        })
    }

    /** Sends a frame to every topic of a channel. */
    publishToAll(channel: string, frame: object): void {
        this.last += 1
        const kept: Kept = { place: this.last, frame }
        for (const followed of this.topics.values()) {
            if (followed.channel !== channel) continue
            followed.kept = [...followed.kept, kept].slice(-KEPT_FRAMES)
            for (const client of followed.clients) client.next({ id: this.idOf(kept.place), data: frame })
        }
    }

    /** Ends every stream, for an open one would keep the server from closing. */
    onModuleDestroy(): void {
        for (const { clients } of this.topics.values()) for (const client of clients) client.complete()
        for (const { forget } of this.topics.values()) forget?.()
        this.topics.clear()
        this.heartbeat?.()
        this.heartbeat = null
    }

    private idOf(place: number): string {
        return `${this.run}.${place}`
    }

    /** The frames after an id; all that are kept when the id is of an earlier run. */
    private missedAfter(followed: Followed, after: string): ReadonlyArray<Kept> {
        const prefix = `${this.run}.`
        const place = after.startsWith(prefix) ? Number(after.slice(prefix.length)) : 0
        return Number.isNaN(place) ? followed.kept : followed.kept.filter((each) => each.place > place)
    }

    private follow(topic: RealtimeTopic<object>): Followed {
        const key = keyOf(topic)
        const known = this.topics.get(key)
        known?.forget?.()
        const followed: Followed = known ?? { channel: topic.channel, clients: new Set(), kept: [], forget: null }
        followed.forget = null
        this.topics.set(key, followed)
        return followed
    }

    private leave(topic: RealtimeTopic<object>, followed: Followed, client: Subscriber<MessageEvent>): void {
        followed.clients.delete(client)
        const key = keyOf(topic)
        if (followed.clients.size > 0 || this.topics.get(key) !== followed) return
        followed.forget = this.timer.schedule(() => {
            this.topics.delete(key)
        }, KEPT_FOR_MS)
    }

    private beatLater(): CancelTimer {
        return this.timer.schedule(() => {
            const clients = [...this.topics.values()].flatMap((followed) => [...followed.clients])
            for (const client of clients) client.next({ type: "heartbeat", data: {} })
            this.heartbeat = clients.length > 0 ? this.beatLater() : null
        }, HEARTBEAT_MS)
    }
}
