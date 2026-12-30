import { mock } from "@starci/jest-preset"
import { Test } from "@nestjs/testing"
import type { Redis } from "ioredis"
import { RealtimeRedisClient, topicKey } from "./realtime-redis.client"

const COMMANDS: unique symbol = Symbol("spec.commands")
const LISTENER: unique symbol = Symbol("spec.listener")
const REF = { channel: "things", member: '["u-1"]' }

/** The connections as doubles, with what each was told to do on an event. */
const build = async () => {
    const commands = mock<Redis>()
    const listener = mock<Redis>()
    const heard = new Map<string, (...args: Array<unknown>) => void>()
    for (const [name, connection] of Object.entries({ commands, listener }))
        connection.on.mockImplementation((event, callback) => {
            heard.set(`${name}.${String(event)}`, callback)
            return connection
        })
    listener.subscribe.mockResolvedValue(1)
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: COMMANDS, useValue: commands },
            { provide: LISTENER, useValue: listener },
            {
                provide: RealtimeRedisClient,
                inject: [COMMANDS, LISTENER],
                useFactory: (one: Redis, two: Redis) => new RealtimeRedisClient(one, two, "p"),
            },
        ],
    }).compile()
    const client = moduleRef.get(RealtimeRedisClient)
    const handlers = { wake: jest.fn(), reread: jest.fn(), lost: jest.fn(), back: jest.fn() }
    const say = (event: string, ...args: Array<unknown>) => heard.get(event)?.(...args)
    return { client, commands, listener, handlers, say }
}

describe("RealtimeRedisClient", () => {
    it("tells the hub of a wake by the name of the topic, and of a lost frame", async () => {
        const { client, handlers, say } = await build()
        client.listen(handlers)

        say("listener.message", "p:wake", `p:${topicKey(REF)}`)
        say("listener.message", "p:wake", "reread")

        expect(handlers.wake.mock.calls).toEqual([[topicKey(REF)]])
        expect(handlers.reread).toHaveBeenCalledTimes(1)
    })

    it("says once that the server is away, and that it is back once it listens again", async () => {
        const { client, listener, handlers, say } = await build()
        client.listen(handlers)

        say("commands.close")
        say("commands.error", new Error("gone"))
        const awayThen = client.isDown()
        say("commands.ready")
        await client.listening()
        await Promise.resolve()

        expect([awayThen, client.isDown()]).toEqual([true, false])
        expect(handlers.lost).toHaveBeenCalledTimes(1)
        expect(handlers.back).toHaveBeenCalledTimes(1)
        expect(listener.subscribe.mock.calls).toEqual([["p:wake"], ["p:wake"]])
    })
})

describe("RealtimeRedisClient connections", () => {
    it("is back only once both connections are", async () => {
        const { client, handlers, say } = await build()
        client.listen(handlers)

        say("commands.close")
        say("listener.close")
        say("commands.ready")
        await client.listening()
        const stillAway = client.isDown()
        say("listener.ready")
        await client.listening()
        await Promise.resolve()

        expect([stillAway, client.isDown()]).toEqual([true, false])
        expect(handlers.lost).toHaveBeenCalledTimes(1)
        expect(handlers.back).toHaveBeenCalledTimes(1)
    })

    it("says nothing of a connection that its own close ends", async () => {
        const { client, handlers, say } = await build()
        client.listen(handlers)

        await client.close()
        say("commands.close")

        expect(handlers.lost).not.toHaveBeenCalled()
    })
})

describe("RealtimeRedisClient commands", () => {
    it("registers a topic and answers its run and place", async () => {
        const { client, commands } = await build()
        commands.eval.mockResolvedValue(["run-1", "7"])

        await expect(client.register(REF, "new-run")).resolves.toEqual({ run: "run-1", last: 7 })
        expect(commands.eval.mock.calls[0]?.slice(1)).toEqual([
            3,
            "p:things:topics",
            `p:${topicKey(REF)}:meta`,
            `p:${topicKey(REF)}:frames`,
            REF.member,
            300_000,
            "new-run",
        ])
    })

    it("publishes a frame with the readers of a part as data", async () => {
        const { client, commands } = await build()
        commands.eval.mockResolvedValue(1)

        await client.publish("things", { n: 1 }, { reach: "only", only: "a" })
        await client.publish("things", { n: 2 }, { reach: "every" })

        expect(commands.eval.mock.calls.map((call) => call.slice(2))).toEqual([
            ["p:things:topics", "p:things:", '{"n":1}', "only", "a", 500, "p:wake"],
            ["p:things:topics", "p:things:", '{"n":2}', "every", "", 500, "p:wake"],
        ])
    })

    it("reads the frames after a place and leaves out what is no frame", async () => {
        const { client, commands } = await build()
        commands.xrange.mockResolvedValue([
            ["3-0", ["frame", '{"n":3}']],
            ["4-0", ["frame", "broken"]],
        ])

        await expect(client.read(REF, 2)).resolves.toEqual([{ place: 3, frame: { n: 3 } }])
        expect(commands.xrange).toHaveBeenCalledWith(`p:${topicKey(REF)}:frames`, "3", "+")
    })

    it("announces a lost frame on the wake channel", async () => {
        const { client, commands } = await build()

        await client.announceReread()

        expect(commands.publish).toHaveBeenCalledWith("p:wake", "reread")
    })

    it("lets what waits go out before it closes, and drops it when the server is away", async () => {
        const up = await build()
        await up.client.close()
        const away = await build()
        away.client.listen(away.handlers)
        away.say("commands.close")
        await away.client.close()

        expect([up.commands.quit.mock.calls.length, up.listener.disconnect.mock.calls.length]).toEqual([1, 1])
        expect([away.commands.quit.mock.calls.length, away.commands.disconnect.mock.calls.length]).toEqual([0, 1])
    })
})
