import { Test } from "@nestjs/testing"
import { FakeClock, mock } from "@starci/jest-preset"
import { logDraft, simulationVendor, vendorRecord } from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"

const KEY = "key_supersecret9999"

const build = async () => {
    const store = mock<SimulationStoreService>()
    const registry = mock<VendorRegistryService>()
    store.vendor.mockReturnValue(vendorRecord({ settings: { webhookUrl: "", values: { apiKey: KEY, auth: "key" } } }))
    registry.all.mockReturnValue([simulationVendor()])
    const moduleRef = await Test.createTestingModule({
        providers: [
            SimulationLogService,
            { provide: CLOCK, useValue: new FakeClock("2026-01-01T00:00:00.000Z") },
            { provide: SimulationStoreService, useValue: store },
            { provide: VendorRegistryService, useValue: registry },
        ],
    }).compile()
    return moduleRef.get(SimulationLogService)
}

describe("SimulationLog", () => {
    it("masks secrets in headers, target, bodies and signed text", async () => {
        const log = await build()

        log.add(
            logDraft({
                target: "/cb?access_token=EAAtoken12345",
                requestHeaders: { authorization: `Apikey ${KEY}`, "content-type": "application/x-www-form-urlencoded" },
                requestBody: Buffer.from(
                    "client_secret=cs_abcdef7777&code_verifier=verifier8888&refresh_token=rt_zzzz6666",
                ),
                responseBody: '{"access_token":"at_issued5555","echo":"cs_abcdef7777"}',
                signedText: `1700.body${KEY}`,
            }),
        )

        const [line] = log.read({}).entries
        const written = JSON.stringify(line)
        for (const secret of [KEY, "EAAtoken12345", "cs_abcdef7777", "verifier8888", "rt_zzzz6666", "at_issued5555"])
            expect(written).not.toContain(secret)
        expect(line?.requestHeaders.authorization).toBe("Apikey ****9999")
        expect(line?.target).toBe("/cb?access_token=****2345")
        expect(line?.signedText).toBe("1700.body****9999")
        expect(log.mask(`again at_issued5555`)).toBe("again ****5555")
    })

    it("records a control change with its input masked", async () => {
        const log = await build()

        log.control("sample", "PUT", "/_sim/app/sample", { values: { apiKey: KEY } })

        expect(log.read({ kind: "control" }).entries[0]).toMatchObject({
            method: "PUT",
            requestBody: '{"values":{"apiKey":"****9999"}}',
        })
    })

    it("shows a binary body by its size", async () => {
        const log = await build()

        log.add(logDraft({ requestHeaders: { "content-type": "image/png" }, requestBody: Buffer.alloc(3) }))

        expect(log.read({}).entries[0]?.requestBody).toBe("[3 bytes]")
    })

    it("answers the newest lines oldest first, or the lines after a sequence, and filters", async () => {
        const log = await build()
        for (const vendor of ["a", "b", "a", "a"]) log.add(logDraft({ vendor }))

        expect(log.read({ limit: 2 })).toMatchObject({ entries: [{ sequence: 3 }, { sequence: 4 }], last: 4 })
        expect(log.read({ after: 1, limit: 2 })).toMatchObject({ entries: [{ sequence: 2 }, { sequence: 3 }], last: 3 })
        expect(log.read({ vendor: "a", after: 1 }).entries.map((line) => line.sequence)).toEqual([3, 4])
        expect(log.read({ kind: "webhook" })).toEqual({ entries: [], last: 4 })
    })

    it("keeps the last 2000 lines", async () => {
        const log = await build()
        for (let index = 0; index < 2001; index += 1) log.add(logDraft())

        const page = log.read({ limit: 3000 })

        expect(page.entries).toHaveLength(2000)
        expect(page.entries[0]?.sequence).toBe(2)
    })
})
