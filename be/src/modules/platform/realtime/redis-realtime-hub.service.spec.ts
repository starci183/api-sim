import type { MessageEvent } from "@nestjs/common"
import { Test } from "@nestjs/testing"
import { fakeIds, mock } from "@starci/jest-preset"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { IDS } from "@modules/platform/ids"
import { readJson } from "@modules/platform/primitives"
import { SystemTimerService, TIMER, type Timer } from "@modules/platform/retry"
import { RedisRealtimeHub } from "./redis-realtime-hub.service"
import { REALTIME_REDIS } from "./realtime.decorators"
import type { FramePart, RealtimeTopic } from "./realtime.contracts"
import { takesFrame } from "./realtime-frame.policy"
import {
    topicKey,
    type PlacedFrame,
    type RealtimeRedisClient,
    type RealtimeRedisHandlers,
    type TopicRef,
} from "./realtime-redis.client"

const CHANNEL = "things"
const mine: RealtimeTopic<object> = { channel: CHANNEL, owner: "u-1" }

/** A topic as the server holds it. */
interface Stored {
    /** The channel and member. */
    readonly ref: TopicRef
    /** Its run. */
    readonly run: string
    /** What was published to it, in order. */
    readonly frames: Array<PlacedFrame>
}

/** The server as every replica sees it: its topics, and who listens. */
class FakeServer {
    private readonly topics = new Map<string, Stored>()
    private readonly listeners: Array<RealtimeRedisHandlers> = []
    private down = false

    /** Answers the calls of one replica's client. */
    serve(client: ReturnType<typeof mock<RealtimeRedisClient>>): void {
        client.listen.mockImplementation((handlers) => {
            this.listeners.push(handlers)
        })
        client.listening.mockResolvedValue()
        client.isDown.mockImplementation(() => this.down)
        client.register.mockImplementation((ref, run) => Promise.resolve(this.register(ref, run)))
        client.publish.mockImplementation((channel, frame, part) => Promise.resolve(this.append(channel, frame, part)))
        client.read.mockImplementation((ref, after) => Promise.resolve(this.read(ref, after)))
        client.announceReread.mockImplementation(() => Promise.resolve(this.tell((handlers) => handlers.reread())))
        client.close.mockResolvedValue()
    }

    forget(): void {
        this.topics.clear()
    }

    stop(): void {
        this.down = true
        this.tell((handlers) => handlers.lost())
    }

    start(): void {
        this.down = false
        this.tell((handlers) => handlers.back())
    }

    private tell(say: (handlers: RealtimeRedisHandlers) => void): void {
        for (const handlers of this.listeners) say(handlers)
    }

    private register(ref: TopicRef, run: string) {
        const key = topicKey(ref)
        const stored = this.topics.get(key) ?? { ref, run, frames: [] }
        this.topics.set(key, stored)
        return { run: stored.run, last: stored.frames.length }
    }

    private append(channel: string, frame: object, part: FramePart): void {
        for (const [key, { ref, frames }] of this.topics) {
            const member = readJson(ref.member)
            const topicPart = Array.isArray(member) && typeof member[1] === "string" ? member[1] : undefined
            if (ref.channel !== channel || !takesFrame(topicPart, part)) continue
            frames.push({ place: frames.length + 1, frame })
            this.tell((handlers) => handlers.wake(key))
        }
    }

    private read(ref: TopicRef, after: number): Array<PlacedFrame> {
        return (this.topics.get(topicKey(ref))?.frames ?? []).filter(({ place }) => place > after)
    }
}

/** Waits for what the hub does of its own after a call. */
const settle = () => jest.advanceTimersByTimeAsync(0)

const replica = async (server: FakeServer, run: string) => {
    const client = mock<RealtimeRedisClient>()
    server.serve(client)
    const timer = mock<Timer>()
    const host = new SystemTimerService()
    timer.schedule.mockImplementation((callback, delayMs) => host.schedule(callback, delayMs))
    const logger = mock<Logger>()
    const moduleRef = await Test.createTestingModule({
        providers: [
            RedisRealtimeHub,
            { provide: REALTIME_REDIS, useValue: client },
            { provide: TIMER, useValue: timer },
            { provide: IDS, useValue: fakeIds(run) },
            { provide: LOGGER, useValue: logger },
        ],
    }).compile()
    const hub = moduleRef.get(RedisRealtimeHub)
    hub.onModuleInit()
    const follow = async (topic = mine, after?: string) => {
        const got: Array<MessageEvent> = []
        const ended = jest.fn()
        const subscription = hub
            .stream(topic, { after })
            .subscribe({ next: (event) => got.push(event), complete: ended })
        await settle()
        const frames = () => got.filter((event) => event.type === undefined).map(({ data }) => data)
        const ids = () => got.filter((event) => event.type === undefined).map(({ id }) => id)
        const beats = () => got.filter((event) => event.type === "heartbeat")
        return { frames, ids, beats, ended, leave: () => subscription.unsubscribe() }
    }
    const publish = async (frame: object, part: FramePart = { reach: "every" }) => {
        hub.publishToAll(CHANNEL, frame, part)
        await settle()
    }
    return { hub, follow, publish, client, logger }
}

describe("RedisRealtimeHub", () => {
    beforeEach(() => jest.useFakeTimers())
    afterEach(() => jest.useRealTimers())

    it("brings a push of one replica to a reader held by another", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        const two = await replica(server, "b2")
        const reader = await two.follow()

        await one.publish({ n: 1 })

        expect(reader.frames()).toEqual([{ n: 1 }])
        expect(reader.beats()).toHaveLength(1)
    })

    it("goes on at another replica after the last id a reader got, once", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        const two = await replica(server, "b2")
        const first = await one.follow()
        await one.publish({ n: 1 })
        first.leave()
        await one.publish({ n: 2 })

        const back = await two.follow(mine, first.ids().at(-1))
        await one.publish({ n: 3 })

        expect(back.frames()).toEqual([{ n: 2 }, { n: 3 }])
        expect(back.beats()[0]?.id).toBe(first.ids().at(-1))
    })

    it("gives a part its own frames and those for every part", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        const reader = await one.follow({ ...mine, part: "a" })

        await one.publish({ n: 1 }, { reach: "only", only: "b" })
        await one.publish({ n: 2 }, { reach: "only", only: "a" })
        await one.publish({ n: 3 })

        expect(reader.frames()).toEqual([{ n: 2 }, { n: 3 }])
    })
})

describe("RedisRealtimeHub with the server away", () => {
    beforeEach(() => jest.useFakeTimers())
    afterEach(() => jest.useRealTimers())

    it("keeps an open stream while the server is away and reads on from its place", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        const reader = await one.follow()

        server.stop()
        await jest.advanceTimersByTimeAsync(15_000)
        server.start()
        await one.publish({ n: 1 })

        expect(reader.ended).not.toHaveBeenCalled()
        expect(reader.beats()).toHaveLength(2)
        expect(reader.frames()).toEqual([{ n: 1 }])
    })

    it("answers a stream opened while the server is away, and ends it once it can read again", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        server.stop()
        const opened = await one.follow()

        expect(opened.beats()).toHaveLength(1)
        expect(opened.ended).toHaveBeenCalledTimes(1)
    })

    it("ends a stream whose topic was lost, so that its reader reads again", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        const reader = await one.follow()

        server.forget()
        server.stop()
        server.start()
        await settle()

        expect(reader.ended).toHaveBeenCalledTimes(1)
    })

    it("never fails a publish, and tells every reader to read again once a lost one can be said", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        const two = await replica(server, "b2")
        const reader = await two.follow()
        one.client.publish.mockRejectedValue(new Error("gone"))

        server.stop()
        expect(() => one.hub.publishToAll(CHANNEL, { n: 1 }, { reach: "every" })).not.toThrow()
        await settle()
        expect(reader.ended).not.toHaveBeenCalled()
        server.start()
        await settle()

        expect(one.logger.error).toHaveBeenCalled()
        expect(reader.ended).toHaveBeenCalledTimes(1)
    })

    it("lets no more than a thousand publishes wait", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        one.client.publish.mockReturnValue(new Promise<void>(() => undefined))

        server.stop()
        for (let n = 0; n <= 1000; n += 1) one.hub.publishToAll(CHANNEL, { n }, { reach: "every" })

        expect(one.client.publish).toHaveBeenCalledTimes(1000)
    })
})

describe("RedisRealtimeHub streams", () => {
    beforeEach(() => jest.useFakeTimers())
    afterEach(() => jest.useRealTimers())

    it("lets a reader go when its topic cannot be set up", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        one.client.register.mockRejectedValue(new Error("full"))

        const reader = await one.follow()

        expect(reader.ended).toHaveBeenCalledTimes(1)
    })

    it("ends every stream and its connections when the app closes, and leaves no timer", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        const reader = await one.follow()

        await one.hub.onModuleDestroy()

        expect(reader.ended).toHaveBeenCalledTimes(1)
        expect(one.client.close).toHaveBeenCalledTimes(1)
        expect(jest.getTimerCount()).toBe(0)
    })

    it("ends the oldest of one owner's streams when a 51st opens", async () => {
        const server = new FakeServer()
        const one = await replica(server, "a1")
        const oldest = await one.follow()
        for (let n = 2; n <= 50; n += 1) await one.follow({ ...mine, part: `part-${n}` })

        await one.follow({ ...mine, part: "one-more" })

        expect(oldest.ended).toHaveBeenCalledTimes(1)
    })
})
