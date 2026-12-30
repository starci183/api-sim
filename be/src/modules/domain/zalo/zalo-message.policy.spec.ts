import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { zaloUserId } from "./zalo-secret.policy"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.message.policy")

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

/** Gives the vendor a living access token, and answers the header that carries it. */
const signedIn = (sim: SimulationHarness) => {
    Object.assign(Object(sim.state), {
        tokens: {
            accessToken: "access-a",
            accessExpiresAt: "2026-03-01T00:00:00.000Z",
            accessValid: true,
            renewalToken: "renewal-a",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
        },
    })
    return { access_token: "access-a" }
}

const USER = zaloUserId("oa", "p-an", "tiem-mau")

const say = (sim: SimulationHarness, message: object, userId = USER) =>
    sim.call("POST", "/v3.0/oa/message/cs", {
        headers: signedIn(sim),
        json: { recipient: { user_id: userId }, message },
    })

const media = (element: object) => ({
    attachment: { type: "template", payload: { template_type: "media", elements: [element] } },
})

const file = (token: string) => ({ attachment: { type: "file", payload: { token } } })

/** Keeps one picture and one file, as the upload calls would. */
const uploaded = (sim: SimulationHarness) => {
    Object.assign(Object(sim.state), {
        uploads: [
            { id: "image-1", kind: "image", name: "a.png", type: "image/png", content: "" },
            { id: "file-1", kind: "file", name: "a.pdf", type: "application/pdf", content: "" },
        ],
    })
}

afterEach(stopSimulations)

describe("a Zalo consultation message", () => {
    it("adds the text to the chat and counts the free replies down", async () => {
        const sim = await build()

        const first = await say(sim, { text: "hello" })
        const second = await say(sim, { text: "again" })

        expect(first.json).toMatchObject({
            error: 0,
            data: {
                message_id: at(sim.state, "conversations", 0, "messages", 1, "id"),
                user_id: USER,
                sent_time: String(Date.parse("2026-01-15T03:00:00.000Z")),
                quota: { quota_type: "reply", remain: "7", total: "8" },
            },
        })
        expect(at(second.json, "data", "quota", "remain")).toBe("6")
        expect(at(sim.state, "conversations", 0, "messages", 1)).toMatchObject({ from: "oa", text: "hello" })
        await sim.close()
    })

    it("never shows fewer than no replies", async () => {
        const sim = await build()

        for (let sent = 0; sent < 8; sent += 1) await say(sim, { text: "x" })
        const ninth = await say(sim, { text: "x" })

        expect(at(ninth.json, "data", "quota", "remain")).toBe("0")
        await sim.close()
    })

    it("takes a text of 2000 characters and refuses one more", async () => {
        const sim = await build()

        const full = await say(sim, { text: "x".repeat(2000) })
        const over = await say(sim, { text: "x".repeat(2001) })

        expect([at(full.json, "error"), at(over.json, "error")]).toEqual([0, -210])
        await sim.close()
    })

    it("refuses a broken body, an unknown user and an empty message", async () => {
        const sim = await build()

        const broken = await sim.call("POST", "/v3.0/oa/message/cs", { headers: signedIn(sim), body: "{" })
        const unknown = await say(sim, { text: "x" }, "1")
        const empty = await say(sim, {})

        expect([broken, unknown, empty].map((answer) => at(answer.json, "error"))).toEqual([-201, -201, -201])
        expect(sim.received).toHaveLength(0)
        await sim.close()
    })
})

describe("the attachments of a consultation message", () => {
    it("sends an uploaded picture, a picture by address, a sticker and a file", async () => {
        const sim = await build()
        uploaded(sim)

        await say(sim, media({ media_type: "image", attachment_id: "image-1" }))
        await say(sim, media({ media_type: "image", url: "https://media.example.test/b.png" }))
        await say(sim, media({ media_type: "sticker", attachment_id: "sticker-ok" }))
        await say(sim, file("file-1"))

        expect(at(sim.state, "conversations", 0, "messages")).toMatchObject([
            { from: "customer" },
            { kind: "image", url: `${sim.origin}/files/image-1` },
            { kind: "image", url: "https://media.example.test/b.png" },
            { kind: "sticker", url: `${sim.origin}/files/sticker-ok` },
            { kind: "file", url: `${sim.origin}/files/file-1`, fileName: "a.pdf" },
        ])
        await sim.close()
    })

    it("refuses what was not uploaded as that kind, and unknown types", async () => {
        const sim = await build()
        uploaded(sim)

        const answers = [
            await say(sim, media({ media_type: "image", attachment_id: "file-1" })),
            await say(sim, media({ media_type: "sticker", attachment_id: "sticker-none" })),
            await say(sim, media({ media_type: "gif" })),
            await say(sim, { attachment: { type: "template", payload: { template_type: "media" } } }),
            await say(sim, file("image-1")),
            await say(sim, { attachment: { type: "audio", payload: {} } }),
        ]

        expect(answers.map((answer) => at(answer.json, "error"))).toEqual([-100, -201, -201, -201, -201, -233])
        expect(at(sim.state, "conversations", 0, "messages", "length")).toBeUndefined()
        expect(sim.received).toHaveLength(0)
        await sim.close()
    })
})

describe("the consultation window", () => {
    it("tells a follower who never wrote apart from one who does not follow", async () => {
        const sim = await build()
        await sim.act("follow", { profileId: "p-binh", following: false })
        const userId = zaloUserId("oa", "p-binh", "tiem-mau")

        const stranger = await say(sim, { text: "x" }, userId)
        Object.assign(Object(at(sim.state, "conversations", 1)), { following: true })
        const silent = await say(sim, { text: "x" }, userId)

        expect([at(stranger.json, "error"), at(silent.json, "error")]).toEqual([-213, -232])
        await sim.close()
    })

    it("stops showing the free replies after 48 hours and closes after seven days", async () => {
        const sim = await build()
        const hour = 3_600_000

        await sim.forward(47 * hour)
        const last = await say(sim, { text: "x" })
        await sim.forward(1)
        const after = await say(sim, { text: "x" })
        await sim.forward(120 * hour - 1)
        const edge = await say(sim, { text: "x" })
        await sim.forward(1)
        const late = await say(sim, { text: "x" })

        expect(at(last.json, "data", "quota", "remain")).toBe("7")
        expect([at(after.json, "error"), at(after.json, "data", "quota")]).toEqual([0, undefined])
        expect([at(edge.json, "error"), at(late.json, "error")]).toEqual([0, -230])
        await sim.close()
    })
})
