import { Injectable, type MessageEvent, type OnModuleDestroy } from "@nestjs/common"
import { Observable, type Subscriber } from "rxjs"
import { InjectIds, type Ids } from "@modules/platform/ids"
import { InjectTimer, type CancelTimer, type Timer } from "@modules/platform/retry"
import type { RealtimeTopic, StreamStart } from "./realtime.contracts"
import type { RealtimeHub } from "./realtime.port"

/** How many frames a topic keeps for a client that comes back. */
const KEPT_FRAMES = 500
/** How many streams one owner may hold open, over all parts of a channel; one more ends the oldest. */
const MOST_CLIENTS = 50
/** How long a topic nobody follows is kept, so that a lost connection resumes. */
const KEPT_FOR_MS = 300_000
/** Shorter than the idle limit of a proxy in front of the API. */
const HEARTBEAT_MS = 15_000
/** What a client waits before its first try to come back. */
const RETRY_MS = 1000

/** A frame with its place in the order of its topic. */
interface Kept {
    readonly place: number
    readonly frame: object
}

/** A topic somebody follows, or followed a short while ago. */
interface Followed {
    /** What it was asked for as; the channel and the part decide which frames it takes. */
    readonly topic: RealtimeTopic<object>
    /** New for each topic that is set up, so an id of an earlier one is known to be one. */
    readonly run: string
    readonly clients: Set<Subscriber<MessageEvent>>
    kept: ReadonlyArray<Kept>
    /** The place of its newest frame. Each topic counts for itself: a count over all would show what it does not get. */
    last: number
    forget: CancelTimer | null
}

const keyOf = ({ channel, owner, part }: RealtimeTopic<object>): string =>
    JSON.stringify(part === undefined ? [channel, owner] : [channel, owner, part.id])

/** Whose streams are counted together: a client names the part itself, so a count for each part would be no limit. */
const holderOf = ({ channel, owner }: RealtimeTopic<object>): string => JSON.stringify([channel, owner])

/** The id a client resumes after. */
const idOf = ({ run }: Followed, place: number): string => `${run}.${place}`

/** The frames after an id; all that are kept when the id is not of this topic as it stands. */
const missedAfter = ({ run, kept }: Followed, after: string): ReadonlyArray<Kept> => {
    const prefix = `${run}.`
    const place = after.startsWith(prefix) ? Number(after.slice(prefix.length)) : 0
    return Number.isNaN(place) ? kept : kept.filter((each) => each.place > place)
}

@Injectable()
/** The hub of an app that runs as one process: the topics, the frames they keep and their clients, all in memory. */
export class MemoryRealtimeHub implements RealtimeHub, OnModuleDestroy {
    private readonly topics = new Map<string, Followed>()
    /** The open streams of each owner, the oldest first. */
    private readonly held = new Map<string, Set<Subscriber<MessageEvent>>>()
    private heartbeat: CancelTimer | null = null

    constructor(
        @InjectTimer() private readonly timer: Timer,
        @InjectIds() private readonly ids: Ids,
    ) {}

    /** Follows a topic: a heartbeat at once, then what the client missed, then each frame as it comes. */
    stream<Frame extends object>(topic: RealtimeTopic<Frame>, { after }: StreamStart = {}): Observable<MessageEvent> {
        return new Observable<MessageEvent>((client) => {
            const followed = this.follow(topic)
            const missed = after === undefined ? [] : missedAfter(followed, after)
            // At once, so that a proxy passes the headers on; its id lets a client resume that never got a frame.
            const start = missed.length > 0 && after !== undefined ? after : idOf(followed, followed.last)
            client.next({ type: "heartbeat", id: start, retry: RETRY_MS, data: {} })
            for (const { place, frame } of missed) client.next({ id: idOf(followed, place), data: frame })
            this.hold(topic, client)
            followed.clients.add(client)
            this.heartbeat ??= this.beatLater()
            return () => {
                this.leave(topic, followed, client)
            }
        })
    }

    /** Sends a frame to every topic of a channel whose part it is. */
    publishToAll(channel: string, frame: object): void {
        for (const followed of this.topics.values()) {
            const { part } = followed.topic
            if (followed.topic.channel !== channel || part?.takes(frame) === false) continue
            followed.last += 1
            followed.kept = [...followed.kept, { place: followed.last, frame }].slice(-KEPT_FRAMES)
            for (const client of followed.clients) client.next({ id: idOf(followed, followed.last), data: frame })
        }
    }

    /** Ends every stream, for an open one would keep the server from closing. */
    onModuleDestroy(): void {
        for (const { clients } of this.topics.values()) for (const client of clients) client.complete()
        for (const { forget } of this.topics.values()) forget?.()
        this.topics.clear()
        this.held.clear()
        this.heartbeat?.()
        this.heartbeat = null
    }

    private follow(topic: RealtimeTopic<object>): Followed {
        const key = keyOf(topic)
        const known = this.topics.get(key)
        known?.forget?.()
        const followed: Followed = known ?? {
            topic,
            run: this.ids.next(),
            clients: new Set(),
            kept: [],
            last: 0,
            forget: null,
        }
        followed.forget = null
        this.topics.set(key, followed)
        return followed
    }

    private hold(topic: RealtimeTopic<object>, client: Subscriber<MessageEvent>): void {
        const [oldest, ...others] = this.held.get(holderOf(topic)) ?? []
        if (others.length + 1 >= MOST_CLIENTS) oldest?.complete()
        this.held.set(holderOf(topic), (this.held.get(holderOf(topic)) ?? new Set()).add(client))
    }

    private leave(topic: RealtimeTopic<object>, followed: Followed, client: Subscriber<MessageEvent>): void {
        const held = this.held.get(holderOf(topic))
        held?.delete(client)
        if (held?.size === 0) this.held.delete(holderOf(topic))
        followed.clients.delete(client)
        const key = keyOf(topic)
        if (followed.clients.size > 0 || this.topics.get(key) !== followed) return
        followed.forget = this.timer.schedule(() => {
            this.topics.delete(key)
        }, KEPT_FOR_MS)
    }

    private beatLater(): CancelTimer {
        return this.timer.schedule(() => {
            const followed = [...this.topics.values()].filter(({ clients }) => clients.size > 0)
            // With the place it stands at: an event without an id is given a number of its own by Nest, and a client that
            // comes back with that number would be sent all that is kept.
            for (const each of followed)
                for (const client of each.clients)
                    client.next({ type: "heartbeat", id: idOf(each, each.last), data: {} })
            this.heartbeat = followed.length > 0 ? this.beatLater() : null
        }, HEARTBEAT_MS)
    }
}
