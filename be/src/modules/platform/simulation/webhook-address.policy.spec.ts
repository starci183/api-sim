import { Test } from "@nestjs/testing"
import { isLoopback, isRealHost, mayReceive, webhookHost } from "./webhook-address.policy"

const WEBHOOK_ADDRESS_POLICY: unique symbol = Symbol("simulation.webhook-address.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly isLoopback: typeof isLoopback
    readonly isRealHost: typeof isRealHost
    readonly mayReceive: typeof mayReceive
    readonly webhookHost: typeof webhookHost
}

/** A developer's machine with nothing listed. */
const LOCAL = { allowedHosts: [], isPublic: false }

describe("webhook address rules", () => {
    let subject: Subject

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [
                { provide: WEBHOOK_ADDRESS_POLICY, useValue: { isLoopback, isRealHost, mayReceive, webhookHost } },
            ],
        }).compile()
        subject = moduleRef.get<Subject>(WEBHOOK_ADDRESS_POLICY)
    })

    it.each([
        ["not a url", { refusal: "malformed" }],
        ["ftp://127.0.0.1/x", { refusal: "scheme" }],
        ["http://user@127.0.0.1/x", { refusal: "scheme" }],
        ["https://LOCALHOST.:3000/hook", { host: "localhost" }],
        ["http://[::1]:3000/hook", { host: "::1" }],
        ["http://127.1/hook", { host: "127.0.0.1" }],
    ])("reads the host of %s", (url, expected) => {
        expect(subject.webhookHost(url)).toEqual(expected)
    })

    it("knows a real host and everything under it, and no look-alike", () => {
        expect(subject.isRealHost("graph.vendor.com", ["graph.vendor.com"])).toBe(true)
        expect(subject.isRealHost("eu.graph.vendor.com", ["graph.vendor.com"])).toBe(true)
        expect(subject.isRealHost("graph.vendor.com.example", ["graph.vendor.com"])).toBe(false)
    })

    it.each(["127.0.0.1", "127.9.8.7", "::1", "::ffff:127.0.0.1"])("treats %s as this machine", (address) => {
        expect(subject.isLoopback(address)).toBe(true)
    })

    it.each(["0.0.0.0", "10.0.0.5", "192.168.1.2", "169.254.169.254", "8.8.8.8", "::", "fe80::1"])(
        "treats %s as elsewhere",
        (address) => {
            expect(subject.isLoopback(address)).toBe(false)
        },
    )

    it("lets an unlisted host through only when every address is this machine", () => {
        expect(subject.mayReceive("app.test", ["127.0.0.1"], LOCAL)).toBe(true)
        expect(subject.mayReceive("app.test", ["127.0.0.1", "10.0.0.5"], LOCAL)).toBe(false)
        expect(subject.mayReceive("app.test", [], LOCAL)).toBe(false)
        expect(
            subject.mayReceive("host.docker.internal", ["192.168.65.2"], {
                ...LOCAL,
                allowedHosts: ["host.docker.internal"],
            }),
        ).toBe(true)
    })

    it("sends nothing to the server itself behind a public domain, only to listed hosts", () => {
        const open = { allowedHosts: ["app.test"], isPublic: true }

        expect(subject.mayReceive("localhost", ["127.0.0.1"], open)).toBe(false)
        expect(subject.mayReceive("app.test", ["203.0.113.7"], open)).toBe(true)
    })
})
