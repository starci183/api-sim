import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { HttpErrorCode } from "./errors/http.error"
import type { ListeningServer } from "./http-listener.port"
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

const redirecting = () =>
    Promise.resolve({ status: 302, headers: { location: "http://example.test/next" }, body: Buffer.alloc(0) })

describe("UndiciRawSender", () => {
    it("connects to the pinned address whatever the name says, and returns a redirect unfollowed", async () => {
        const { listener, sender } = await build()
        const server = await listener.listen({ host: HOST, port: 0, maxBodyBytes: 64, onCall: redirecting })
        servers.push(server)

        const answer = await sender.send({
            url: `http://name-that-does-not-exist.invalid:${server.port}/hook`,
            method: "GET",
            headers: {},
            timeoutMs: 5000,
            address: HOST,
        })
        await server.close()

        expect(answer.status).toBe(302)
        expect(answer.headers.location).toBe("http://example.test/next")
    })

    it("fails with the network code when nothing listens", async () => {
        const { listener, sender } = await build()
        const server = await listener.listen({ host: HOST, port: 0, maxBodyBytes: 64, onCall: redirecting })
        servers.push(server)
        await server.close()

        await expect(
            sender.send({
                url: `http://${HOST}:${server.port}/`,
                method: "GET",
                headers: {},
                timeoutMs: 5000,
                address: HOST,
            }),
        ).rejects.toMatchObject({ code: HttpErrorCode.Network })
    })

    it("resolves an address literal to itself", async () => {
        const { sender } = await build()

        await expect(sender.resolve(HOST)).resolves.toEqual([HOST])
    })
})
