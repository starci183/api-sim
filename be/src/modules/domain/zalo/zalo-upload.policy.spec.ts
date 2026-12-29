import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.upload.policy")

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
            accessExpiresAt: "2026-01-16T04:00:00.000Z",
            accessValid: true,
            renewalToken: "renewal-a",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
        },
    })
    return { access_token: "access-a" }
}

/** Posts one multipart file of this type to an upload call. */
const upload = (sim: SimulationHarness, kind: "image" | "file", type: string, text: string) =>
    sim.call("POST", `/v2.0/oa/upload/${kind}`, {
        headers: { ...signedIn(sim), "content-type": "multipart/form-data; boundary=edge" },
        body: [
            "--edge",
            `Content-Disposition: form-data; name="file"; filename="a.bin"`,
            `Content-Type: ${type}`,
            "",
            text,
            "--edge--",
            "",
        ].join("\r\n"),
    })

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

afterEach(stopSimulations)

describe("the Zalo uploads", () => {
    it("answers an attachment id for a picture and a token for a file", async () => {
        const sim = await build()

        const image = await upload(sim, "image", "image/png", "png-bytes")
        const file = await upload(sim, "file", DOCX, "doc-bytes")

        expect(at(image.json, "data")).toEqual({ attachment_id: at(sim.state, "uploads", 0, "id") })
        expect(at(file.json, "data")).toEqual({ token: at(sim.state, "uploads", 1, "id") })
        expect(at(sim.state, "uploads", 0)).toMatchObject({
            kind: "image",
            name: "a.bin",
            type: "image/png",
            content: Buffer.from("png-bytes").toString("base64"),
        })
        await sim.close()
    })

    it("refuses a type the kind does not take and a call without a file", async () => {
        const sim = await build()

        const answers = [
            await upload(sim, "image", "image/gif", "x"),
            await upload(sim, "image", "application/pdf", "x"),
            await upload(sim, "file", "image/png", "x"),
            await sim.call("POST", "/v2.0/oa/upload/file", { headers: signedIn(sim) }),
        ]

        expect(answers.map((answer) => at(answer.json, "error"))).toEqual([-201, -201, -201, -201])
        expect(at(sim.state, "uploads")).toEqual([])
        await sim.close()
    })

    it("takes a picture of 1 MB and a file of 5 MB, and not a byte more", async () => {
        const sim = await build()
        const MB = 1_048_576

        const answers = [
            await upload(sim, "image", "image/png", "x".repeat(MB)),
            await upload(sim, "image", "image/png", "x".repeat(MB + 1)),
            await upload(sim, "file", "application/pdf", "x".repeat(5 * MB)),
            await upload(sim, "file", "application/pdf", "x".repeat(5 * MB + 1)),
        ]

        expect(answers.map((answer) => at(answer.json, "error"))).toEqual([0, -210, 0, -210])
        await sim.close()
    })

    it("keeps the newest fifty only", async () => {
        const sim = await build()
        const old = Array.from({ length: 50 }, (_, index) => ({ id: `old-${index}` }))
        Object.assign(Object(sim.state), { uploads: old })

        await upload(sim, "image", "image/png", "new")

        expect(at(sim.state, "uploads")).toHaveLength(50)
        expect(at(sim.state, "uploads", 0, "id")).toBe("old-1")
        expect(at(sim.state, "uploads", 49, "kind")).toBe("image")
        await sim.close()
    })
})

describe("the files of the vendor port", () => {
    it("serves an upload with its type and without sniffing, with no token", async () => {
        const sim = await build()
        const image = await upload(sim, "image", "image/png", "png-bytes")

        const served = await sim.call("GET", `/files/${String(at(image.json, "data", "attachment_id"))}`)

        expect([served.status, served.text]).toEqual([200, "png-bytes"])
        expect(served.headers).toMatchObject({ "content-type": "image/png", "x-content-type-options": "nosniff" })
        await sim.close()
    })

    it("draws a sticker and answers 404 for an unknown file", async () => {
        const sim = await build()

        const sticker = await sim.call("GET", "/files/sticker-thanks")
        const unknown = await sim.call("GET", "/files/sticker-none")

        expect(sticker.headers["content-type"]).toBe("image/svg+xml")
        expect(sticker.text).toContain(">thanks</text>")
        expect(unknown.status).toBe(404)
        await sim.close()
    })
})
