import type { MessageEvent } from "@nestjs/common"
import { Test } from "@nestjs/testing"
import { fakeIds, mock } from "@starci/jest-preset"
import type { Subscription } from "rxjs"
import { IDS } from "@modules/platform/ids"
import { SystemTimerService, TIMER, type Timer } from "@modules/platform/retry"
import { MemoryRealtimeHub } from "./memory-realtime-hub.service"

const RUN = fakeIds("a1").next()
const CHANNEL = "things"
const mine = { channel: CHANNEL, owner: "u-1" }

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

        hub.publishToAll(CHANNEL, { n: 1 })

        expect(one.frames()).toEqual([[`${RUN}.1`, { n: 1 }]])
        expect(two.frames()).toEqual([[`${RUN}.1`, { n: 1 }]])
        expect(other.frames()).toEqual([])
    })

    it("brings what was missed after the last id, in order and once", async () => {
        const { hub, follow } = await build()
        const first = follow()
        hub.publishToAll(CHANNEL, { n: 1 })
        first.leave()
        hub.publishToAll(CHANNEL, { n: 2 })
        hub.publishToAll(CHANNEL, { n: 3 })

        const back = follow(mine, `${RUN}.1`)
        hub.publishToAll(CHANNEL, { n: 4 })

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
            hub.publishToAll(CHANNEL, { n: 1 })

            expect(follow(mine, after).frames()).toEqual([[`${RUN}.1`, { n: 1 }]])
        },
    )
})

describe("MemoryRealtimeHub over time", () => {
    beforeEach(() => jest.useFakeTimers())
    afterEach(() => jest.useRealTimers())

    it("keeps the newest 500 frames", async () => {
        const { hub, follow } = await build()
        follow()
        for (let n = 1; n <= 501; n += 1) hub.publishToAll(CHANNEL, { n })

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
        hub.publishToAll(CHANNEL, { n: 1 })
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
