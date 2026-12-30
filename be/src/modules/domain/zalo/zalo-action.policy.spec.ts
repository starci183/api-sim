import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.action.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ZALO_VENDOR }, ...simulationProviders(ZALO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof ZALO_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** A permission page left open with PKCE and a state. */
const opened = (sim: SimulationHarness, state: string | null = "s1") => {
    Object.assign(Object(sim.state), {
        signInRequests: [
            {
                id: "req-1",
                appId: sim.settings.values.appId,
                redirectUri: "http://127.0.0.1:3000/back?keep=1",
                state,
                codeChallenge: "challenge-1",
                at: "2026-01-15T03:00:00.000Z",
            },
        ],
    })
}

const back = (result: unknown) => new URL(String(at(result, "redirectTo")))

afterEach(stopSimulations)

describe("answering the permission page", () => {
    it("hands out a code good for ten minutes and closes the page", async () => {
        const sim = await build()
        opened(sim)

        const { result } = await sim.act("sign-in", { requestId: "req-1", allow: true })

        const code = back(result).searchParams.get("code")
        expect(code).toMatch(/^[0-9a-f]{48}$/)
        expect(Object.fromEntries(back(result).searchParams)).toEqual({
            keep: "1",
            code,
            oa_id: "4000000000000000001",
            state: "s1",
        })
        expect(at(sim.state, "codes")).toEqual([
            { code, codeChallenge: "challenge-1", expiresAt: "2026-01-15T03:10:00.000Z" },
        ])
        await expect(sim.act("sign-in", { requestId: "req-1", allow: true })).rejects.toMatchObject({
            code: "ZALO_PAGE_CLOSED",
            params: { message: "This permission page is no longer open." },
        })
        await sim.close()
    })

    it("sends a refusal back without a code, and without a state it was not given", async () => {
        const sim = await build()
        opened(sim, null)

        const { result } = await sim.act("sign-in", { requestId: "req-1", allow: false })

        expect(Object.fromEntries(back(result).searchParams)).toEqual({ keep: "1", error: "access_denied" })
        expect([at(sim.state, "codes"), at(sim.state, "signInRequests")]).toEqual([[], []])
        await sim.close()
    })
})

describe("the customer writing", () => {
    it("marks what the account wrote as seen once and opens the window again", async () => {
        const sim = await build()
        Object.assign(Object(at(sim.state, "conversations", 0, "messages", 0)), { from: "oa" })
        await sim.forward(60_000)

        const first = await sim.act("messages", { profileId: "p-an", text: "hi" })
        const second = await sim.act("messages", { profileId: "p-an", text: "again" })

        expect([first.deliveryIds.length, second.deliveryIds.length]).toEqual([2, 1])
        expect(at(sim.state, "conversations", 0, "messages", 0, "seenAt")).toBe("2026-01-15T03:01:00.000Z")
        expect(at(sim.state, "conversations", 0, "lastCustomerAt")).toBe("2026-01-15T03:01:00.000Z")
        await sim.close()
    })

    it("refuses a profile that does not exist and opens no chat for it", async () => {
        const sim = await build()

        await expect(sim.act("messages", { profileId: "nobody", text: "x" })).rejects.toMatchObject({
            params: { message: "There is no such profile." },
        })
        await expect(sim.act("follow", { profileId: "nobody" })).rejects.toMatchObject({ code: "ZALO_PROFILE_MISSING" })
        expect(at(sim.state, "conversations")).toHaveLength(1)
        await sim.close()
    })
})

describe("following and unfollowing", () => {
    it("announces a change only, and opens the window on a follow", async () => {
        const sim = await build()

        const same = await sim.act("follow", { profileId: "p-an" })
        const followed = await sim.act("follow", { profileId: "p-binh" })
        await sim.forward(60_000)
        const unfollowed = await sim.act("follow", { profileId: "p-binh", following: false })

        expect([same, followed, unfollowed].map((done) => done.deliveryIds.length)).toEqual([0, 1, 1])
        expect(unfollowed.result).toMatchObject({ following: false, lastCustomerAt: "2026-01-15T03:00:00.000Z" })
        await sim.close()
    })
})

describe("a template message reaching the phone", () => {
    it("is delivered once", async () => {
        const sim = await build()
        Object.assign(Object(sim.state), {
            templateMessages: [
                {
                    id: "msg-1",
                    phone: "84900000001",
                    profileId: "p-an",
                    templateId: "500001",
                    data: {},
                    text: "x",
                    trackingId: "order-1",
                    at: "2026-01-15T03:00:00.000Z",
                    deliveredAt: null,
                    deliveryId: null,
                },
            ],
        })

        const first = await sim.act("template-delivered", { messageId: "msg-1" })
        await sim.forward(60_000)
        const again = await sim.act("template-delivered", { messageId: "msg-1" })

        expect([first.deliveryIds.length, again.deliveryIds.length]).toEqual([1, 0])
        expect(again.result).toMatchObject({
            deliveredAt: "2026-01-15T03:00:00.000Z",
            deliveryId: first.deliveryIds[0],
        })
        await expect(sim.act("template-delivered", { messageId: "msg-2" })).rejects.toMatchObject({
            params: { message: "There is no template message with this id." },
        })
        await sim.close()
    })
})

describe("the bodies of the actions", () => {
    it("refuses a missing or wrong member before anything changes", async () => {
        const sim = await build()

        for (const [name, input] of [
            ["sign-in", { requestId: "req-1" }],
            ["messages", { profileId: "p-an", kind: "video" }],
            ["follow", {}],
            ["template-delivered", { messageId: 1 }],
        ] as const)
            await expect(sim.act(name, input)).rejects.toMatchObject({ code: "ZALO_INPUT_INVALID" })
        expect(sim.received).toHaveLength(0)
        await sim.close()
    })
})
