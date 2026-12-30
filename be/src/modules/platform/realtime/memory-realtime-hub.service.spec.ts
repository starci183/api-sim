import type { MessageEvent } from "@nestjs/common"
import { Test } from "@nestjs/testing"
import { fakeIds, mock } from "@starci/jest-preset"
import type { Subscription } from "rxjs"
import { IDS } from "@modules/platform/ids"
import { SystemTimerService, TIMER, type Timer } from "@modules/platform/retry"
import { MemoryRealtimeHub } from "./memory-realtime-hub.service"
import type { RealtimeTopic } from "./realtime.contracts"

const made = fakeIds("a1")
/** The runs of the first topic a spec follows, and of the second. */
const RUN = made.next()
const SECOND_RUN = made.next()
const CHANNEL = "things"
const mine: RealtimeTopic<object> = { channel: CHANNEL, owner: "u-1" }
/** A part of the channel. */
const partA: RealtimeTopic<object> = { ...mine, part: "a" }

const build = async () => {
    const timer = mock<Timer>()
    // The host's timers, which the spec has under its hand.
    const host = new SystemTimerService()
    timer.schedule.mockImplementation((callback, delayMs) => host.schedule(callback, delayMs))
    const moduleRef = await Test.createTestingModule({
        providers: [MemoryRealtimeHub, { provide: IDS, useValue: fakeIds("a1") }, { provide: TIMER, useValue: timer }],
    }).compile()
    const hub = moduleRef.get(MemoryRealtimeHub)
    /** A client and all it got; the heartbeats apart from the frames. */
    const follow = (topic = mine, after?: string) => {
        const got: Array<MessageEvent> = []
        const ended = jest.fn()
        const subscription: Subscription = hub
            .stream(topic, { after })
            .subscribe({ next: (event) => got.push(event), complete: ended })
        const frames = () => got.filter((event) => event.type === undefined).map(({ id, data }) => [id, data])
        const beats = () => got.filter((event) => event.type === "heartbeat")
        return { frames, beats, ended, leave: () => subscription.unsubscribe() }
    }
    return { hub, follow }
}

describe("MemoryRealtimeHub", () => {
    beforeEach(() => jest.useFakeTimers())
    afterEach(() => jest.useRealTimers())

    it("answers at once with a heartbeat that says where the client stands", async () => {
        const { follow } = await build()

        expect(follow().beats()).toEqual([{ type: "heartbeat", id: `${RUN}.0`, retry: 1000, data: {} }])
    })

    it("sends a frame to every owner that follows the channel, and to no other channel", async () => {
        const { hub, follow } = await build()
        const one = follow()
        const two = follow({ channel: CHANNEL, owner: "u-2" })
        const other = follow({ channel: "others", owner: "u-1" })

        hub.publishToAll(CHANNEL, { n: 1 }, { reach: "every" })

        expect(one.frames()).toEqual([[`${RUN}.1`, { n: 1 }]])
        expect(two.frames()).toEqual([[`${SECOND_RUN}.1`, { n: 1 }]])
        expect(other.frames()).toEqual([])
    })

    it("brings what was missed after the last id, in order and once", async () => {
        const { hub, follow } = await build()
        const first = follow()
        hub.publishToAll(CHANNEL, { n: 1 }, { reach: "every" })
        first.leave()
        hub.publishToAll(CHANNEL, { n: 2 }, { reach: "every" })
        hub.publishToAll(CHANNEL, { n: 3 }, { reach: "every" })

        const back = follow(mine, `${RUN}.1`)
        hub.publishToAll(CHANNEL, { n: 4 }, { reach: "every" })

        expect(first.frames()).toHaveLength(1)
        expect(back.frames()).toEqual([
            [`${RUN}.2`, { n: 2 }],
            [`${RUN}.3`, { n: 3 }],
            [`${RUN}.4`, { n: 4 }],
        ])
    })

    it.each(["older-run.900", `${RUN}.x`])(
        "replays all it keeps for the id %s, which it does not know",
        async (after) => {
            const { hub, follow } = await build()
            follow()
            hub.publishToAll(CHANNEL, { n: 1 }, { reach: "every" })

            expect(follow(mine, after).frames()).toEqual([[`${RUN}.1`, { n: 1 }]])
        },
    )
})

describe("MemoryRealtimeHub for a part of a channel", () => {
    beforeEach(() => jest.useFakeTimers())
    afterEach(() => jest.useRealTimers())

    it("gives a part of a channel its own frames, live and resumed, with no gap in the ids for the others", async () => {
        const { hub, follow } = await build()
        const whole = follow()
        const part = follow(partA)
        const frames = [{ a: 1 }, { b: 2 }, { b: 3 }, { a: 4 }]
        for (const frame of frames) hub.publishToAll(CHANNEL, frame, { reach: "only", only: "a" in frame ? "a" : "b" })

        const back = follow(partA, `${SECOND_RUN}.1`)
        const fresh = follow(partA)

        expect(whole.frames()).toHaveLength(4)
        expect(part.frames()).toEqual([
            [`${SECOND_RUN}.1`, { a: 1 }],
            [`${SECOND_RUN}.2`, { a: 4 }],
        ])
        expect(back.frames()).toEqual([[`${SECOND_RUN}.2`, { a: 4 }]])
        expect(fresh.beats().map(({ id }) => id)).toEqual([`${SECOND_RUN}.2`])
    })

    it("replays to a part its own frames alone for an id that the whole channel gave", async () => {
        const { hub, follow } = await build()
        follow()
        follow(partA)
        hub.publishToAll(CHANNEL, { a: 1 }, { reach: "only", only: "a" })
        hub.publishToAll(CHANNEL, { b: 2 }, { reach: "only", only: "b" })

        expect(follow(partA, `${RUN}.0`).frames()).toEqual([[`${SECOND_RUN}.1`, { a: 1 }]])
    })

    it("counts the streams of an owner over all parts, whatever parts a client names", async () => {
        const { follow } = await build()
        const oldest = follow()
        for (let n = 2; n <= 50; n += 1) follow({ ...mine, part: `part-${n}` })
        const before = oldest.ended.mock.calls.length

        follow(partA)

        expect(before).toBe(0)
        expect(oldest.ended).toHaveBeenCalledTimes(1)
    })
})

describe("MemoryRealtimeHub over time", () => {
    beforeEach(() => jest.useFakeTimers())
    afterEach(() => jest.useRealTimers())

    it("keeps the newest 500 frames", async () => {
        const { hub, follow } = await build()
        follow()
        for (let n = 1; n <= 501; n += 1) hub.publishToAll(CHANNEL, { n }, { reach: "every" })

        const frames = follow(mine, `${RUN}.0`).frames()

        expect(frames).toHaveLength(500)
        expect(frames[0]).toEqual([`${RUN}.2`, { n: 2 }])
    })

    it("forgets a topic five minutes after its last client left, unless one comes back", async () => {
        const { hub, follow } = await build()
        follow().leave()
        await jest.advanceTimersByTimeAsync(299_999)
        const back = follow()
        await jest.advanceTimersByTimeAsync(1)
        hub.publishToAll(CHANNEL, { n: 1 }, { reach: "every" })
        back.leave()
        await jest.advanceTimersByTimeAsync(300_000)

        expect(back.frames()).toEqual([[`${RUN}.1`, { n: 1 }]])
        expect(follow(mine, `${RUN}.0`).frames()).toEqual([])
    })

    it("beats every 15 seconds while somebody follows, and leaves no timer behind", async () => {
        const { follow } = await build()
        const client = follow()

        await jest.advanceTimersByTimeAsync(30_000)
        client.leave()
        const beats = client.beats().length
        await jest.advanceTimersByTimeAsync(300_000)

        expect(beats).toBe(3)
        expect(client.beats()).toHaveLength(3)
        expect(jest.getTimerCount()).toBe(0)
    })

    it("says in each beat where the client stands, so one that breaks after it misses and repeats nothing", async () => {
        const { hub, follow } = await build()
        const client = follow()
        hub.publishToAll(CHANNEL, { n: 1 }, { reach: "every" })
        await jest.advanceTimersByTimeAsync(15_000)
        client.leave()
        hub.publishToAll(CHANNEL, { n: 2 }, { reach: "every" })

        const beat = client.beats().at(-1)

        expect(beat).toEqual({ type: "heartbeat", id: `${RUN}.1`, data: {} })
        expect(follow(mine, beat?.id).frames()).toEqual([[`${RUN}.2`, { n: 2 }]])
    })

    it("ends the oldest of one owner's streams when a 51st opens, and counts none that was left", async () => {
        const { follow } = await build()
        const oldest = follow()
        for (let n = 0; n < 60; n += 1) follow().leave()
        for (let n = 2; n <= 50; n += 1) follow()
        const before = oldest.ended.mock.calls.length

        follow()

        expect(before).toBe(0)
        expect(oldest.ended).toHaveBeenCalledTimes(1)
    })

    it("ends every stream when the app stops", async () => {
        const { hub, follow } = await build()
        const client = follow()

        hub.onModuleDestroy()

        expect(client.ended).toHaveBeenCalledTimes(1)
        expect(jest.getTimerCount()).toBe(0)
    })
})
