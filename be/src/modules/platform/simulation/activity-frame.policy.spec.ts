import { Test } from "@nestjs/testing"
import { builder } from "@starci/jest-preset"
import { storedDelivery } from "@tests/fixtures/builders/simulation.builder"
import { actionFrame, deliveryFrame, lineFrames, sendingFrame } from "./activity-frame.policy"
import type { SimulationLogEntry } from "./simulation-view.contracts"

const ACTIVITY_FRAME_POLICY: unique symbol = Symbol("simulation.activity-frame.policy")

/** The four functions of the policy. */
interface Subject {
    readonly actionFrame: typeof actionFrame
    readonly deliveryFrame: typeof deliveryFrame
    readonly lineFrames: typeof lineFrames
    readonly sendingFrame: typeof sendingFrame
}

/** The policy under test, resolved through a testing module. */
const build = async (): Promise<Subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: ACTIVITY_FRAME_POLICY, useValue: { actionFrame, deliveryFrame, lineFrames, sendingFrame } },
        ],
    }).compile()
    return moduleRef.get<Subject>(ACTIVITY_FRAME_POLICY)
}

const lineOf = builder<SimulationLogEntry>({
    id: "line-7",
    sequence: 7,
    at: "2026-01-01T00:00:00.000Z",
    vendor: "sample",
    shop: "tiem-mau",
    kind: "api",
    method: "GET",
    target: "/v1/orders",
    status: 200,
    durationMs: 1,
    mode: "normal",
    requestHeaders: {},
    requestBody: "",
    responseHeaders: {},
    responseBody: "",
    signedText: null,
    deliveryId: null,
    failure: null,
})
const place = { vendor: "sample", shop: "tiem-mau" }
const everywhere = { vendor: "", shop: "" }

describe("lineFrames", () => {
    it("tells of a read as a call alone", async () => {
        const subject = await build()
        expect(subject.lineFrames(lineOf({ target: "/v1/orders?key=1" }))).toEqual([
            { type: "call", ...place, method: "GET", path: "/v1/orders", status: 200 },
        ])
    })

    it("leaves a webhook to its delivery", async () => {
        const subject = await build()
        expect(subject.lineFrames(lineOf({ kind: "webhook", method: "POST" }))).toEqual([])
    })

    it.each([
        ["/_sim/app/sample", place, [{ type: "settings", ...place }]],
        ["/_sim/mode/sample", place, [{ type: "settings", ...place }]],
        ["/_sim/retry-speed/sample", place, [{ type: "settings", ...place }]],
        ["/_sim/clock", everywhere, [{ type: "clock", ...everywhere }]],
        ["/_sim/shops/s-1", { vendor: "", shop: "s-1" }, [{ type: "shops", vendor: "", shop: "s-1" }]],
        ["/_sim/world/sample", everywhere, [{ type: "shops", ...everywhere }]],
        ["/_sim/reset", place, [{ type: "state", ...place, what: "reset", id: null }]],
        ["/_sim/reset", everywhere, [{ type: "state", ...everywhere, what: "reset", id: null }]],
        ["/_sim/sample/transfers", place, []],
    ])("tells what %s changed", async (target, where, expected) => {
        const subject = await build()
        const [first] = subject.lineFrames(lineOf({ kind: "control", method: "POST", target, ...where }))

        expect(first === undefined ? [] : [first]).toEqual(expected)
    })

    it("tells of the clock too when a world is loaded or everything is reset", async () => {
        const subject = await build()
        const clock = { type: "clock", ...everywhere }

        expect(subject.lineFrames(lineOf({ kind: "control", target: "/_sim/world", ...everywhere }))).toContainEqual(
            clock,
        )
        expect(subject.lineFrames(lineOf({ kind: "control", target: "/_sim/reset", ...everywhere }))).toContainEqual(
            clock,
        )
        expect(subject.lineFrames(lineOf({ kind: "control", target: "/_sim/reset" }))).not.toContainEqual(clock)
    })

    it("tells of a changed shop alone, for a frame to all would show the other shops that something happened", async () => {
        const subject = await build()
        const line = lineOf({ kind: "control", method: "PATCH", target: "/_sim/shops/s-1", vendor: "", shop: "s-1" })

        expect(subject.lineFrames(line)).toEqual([{ type: "shops", vendor: "", shop: "s-1" }])
    })
})

describe("deliveryFrame", () => {
    it("tells the shop of a connection and the last try, never the address or the body", async () => {
        const subject = await build()
        const first = { number: 1, at: "2026-01-01T00:00:00.000Z", responseBody: "private" }
        const delivery = storedDelivery({
            connection: "tiem-mau:acb",
            state: "waiting",
            attempts: [{ ...first, status: 500, durationMs: 12, failure: "status" }],
        })

        const frame = { type: "delivery", id: "dlv_1", ...place }
        expect(subject.deliveryFrame(delivery)).toEqual({
            ...frame,
            stage: "waiting",
            status: 500,
            durationMs: 12,
            attempt: 1,
        })
        expect(subject.sendingFrame(delivery)).toEqual({
            ...frame,
            stage: "sending",
            status: null,
            durationMs: null,
            attempt: 2,
        })
    })
})

describe("actionFrame", () => {
    it.each([
        [{ id: "m-1" }, "m-1"],
        [{ id: 3 }, "3"],
        [{ id: {} }, null],
        [null, null],
    ])("reads the id of %j", async (result, id) => {
        const subject = await build()
        expect(subject.actionFrame(place, "messages", result)).toEqual({
            type: "state",
            ...place,
            what: "messages",
            id,
        })
    })
})
