import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { LOGGER, type Logger } from "@modules/platform/logging"
import type { InboundCall, ListeningServer } from "./http-listener.port"
import { NodeHttpListener } from "./node-http-listener.adapter"
import { UndiciRawSender } from "./undici-raw-sender.adapter"

const HOST = "127.0.0.1"

/** The servers of the test that runs; they close after it, also when it threw, or jest would never end. */
const servers: Array<ListeningServer> = []

afterEach(async () => {
    await Promise.all(servers.splice(0).map((server) => server.close()))
})

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [NodeHttpListener, UndiciRawSender, { provide: LOGGER, useValue: mock<Logger>() }],
    }).compile()
    return { listener: moduleRef.get(NodeHttpListener), sender: moduleRef.get(UndiciRawSender) }
}

describe("NodeHttpListener", () => {
    it("binds the asked address and hands the handler the exact target, headers and bytes", async () => {
        const { listener, sender } = await build()
        const calls: Array<InboundCall> = []
        const server = await listener.listen({
            host: HOST,
            port: 0,
            maxBodyBytes: 64,
            onCall: (call) => {
                calls.push(call)
                return Promise.resolve({ status: 201, headers: { "x-seen": "yes" }, body: Buffer.from("made") })
            },
        })
        servers.push(server)
        const bytes = Buffer.from([0x7b, 0x20, 0xc3, 0xa1, 0x7d])

        const answer = await sender.send({
            url: `http://${HOST}:${server.port}/a%20b?x=1&x=2`,
            method: "POST",
            headers: { "x-custom": "Keep" },
            body: bytes,
            timeoutMs: 5000,
            address: HOST,
        })
        await server.close()

        expect(server.address).toBe(HOST)
        expect(answer).toMatchObject({ status: 201, body: "made", headers: { "x-seen": "yes" } })
        expect(calls[0]?.target).toBe("/a%20b?x=1&x=2")
        expect(calls[0]?.headers["x-custom"]).toBe("Keep")
        expect(calls[0]?.rawBody.equals(bytes)).toBe(true)
        expect(server.isListening()).toBe(false)
    })

    it("answers 413 to a body over the limit without calling the handler", async () => {
        const { listener, sender } = await build()
        let called = 0
        const server = await listener.listen({
            host: HOST,
            port: 0,
            maxBodyBytes: 4,
            onCall: () => {
                called += 1
                return Promise.resolve({ status: 200, headers: {}, body: Buffer.alloc(0) })
            },
        })
        servers.push(server)

        const answer = await sender.send({
            url: `http://${HOST}:${server.port}/`,
            method: "POST",
            headers: {},
            body: Buffer.from("12345"),
            timeoutMs: 5000,
            address: HOST,
        })
        await server.close()

        expect(answer.status).toBe(413)
        expect(called).toBe(0)
    })
})
