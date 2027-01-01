import { Test } from "@nestjs/testing"
import { fakeIds, FakeClock, mock } from "@starci/jest-preset"
import {
    BUILT_IN_SHOP,
    logDraft,
    withOneShop,
    simulationVendor,
    vendorRecord,
} from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import { IDS } from "@modules/platform/ids"
import { SIM_ACTIVITY, type SimActivityService } from "@modules/platform/sim-activity"
import { SimulationLogService, type LogPage } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { VendorRegistryService } from "./vendor-registry.service"

const KEY = "key_supersecret9999"

const build = async (vendor: Partial<SimulationVendor> = {}, run = "a1") => {
    const activity = mock<SimActivityService>()
    const ids = fakeIds(run)
    const store = mock<SimulationStoreService>()
    withOneShop(store)
    const registry = mock<VendorRegistryService>()
    store.vendor.mockReturnValue(vendorRecord({ settings: { webhookUrl: "", values: { apiKey: KEY, auth: "key" } } }))
    registry.all.mockReturnValue([simulationVendor(vendor)])
    const moduleRef = await Test.createTestingModule({
        providers: [
            SimulationLogService,
            { provide: CLOCK, useValue: new FakeClock("2026-01-01T00:00:00.000Z") },
            { provide: IDS, useValue: ids },
            { provide: SIM_ACTIVITY, useValue: activity },
            { provide: SimulationStoreService, useValue: store },
            { provide: VendorRegistryService, useValue: registry },
        ],
    }).compile()
    return { log: moduleRef.get(SimulationLogService), activity, store }
}

const sequencesOf = (page: LogPage): Array<number> => page.entries.map((line) => line.sequence)

/** Five lines: two API calls, two failed webhooks and one call of another vendor. */
const addMixed = (log: SimulationLogService): void => {
    log.add(logDraft({ target: "/v1/Orders?note=100%_a\\b" }))
    log.add(logDraft({ target: "/v1/orders?note=100xxa/b", status: 500 }))
    log.add(logDraft({ target: "https://app.example.test/hooks", kind: "webhook", status: null }))
    log.add(logDraft({ target: "https://app.example.test/hooks", kind: "webhook", failure: "timeout" }))
    log.add(logDraft({ target: "/v1/pay", vendor: "other", status: 399 }))
}

describe("SimulationLog and those who follow the simulator", () => {
    it("tells of a call without its query, its key or its body", async () => {
        const { log, activity } = await build()

        log.add(
            logDraft({ method: "POST", target: `/bot${KEY}/send?access_token=EAAtoken12345`, requestBody: "private" }),
        )

        expect(activity.publish.mock.calls).toEqual([
            [
                {
                    type: "call",
                    vendor: "sample",
                    shop: "tiem-mau",
                    method: "POST",
                    path: "/bot****9999/send",
                    status: 200,
                },
            ],
            [{ type: "state", vendor: "sample", shop: "tiem-mau", what: "call", id: null }],
        ])
    })
})

describe("SimulationLog", () => {
    it("masks secrets in headers, target, bodies and signed text", async () => {
        const { log } = await build()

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
        expect(log.mask(`again at_issued5555`, BUILT_IN_SHOP.id)).toBe("again ****5555")
    })

    it("records a control change with its input masked", async () => {
        const { log } = await build()

        log.control("sample", "PUT", "/_sim/app/sample", { values: { apiKey: KEY } })

        expect(log.read({ kind: "control" }).entries[0]).toMatchObject({
            method: "PUT",
            requestBody: '{"values":{"apiKey":"****9999"}}',
        })
    })

    it("shows a binary body by its size", async () => {
        const { log } = await build()

        log.add(logDraft({ requestHeaders: { "content-type": "image/png" }, requestBody: Buffer.alloc(3) }))

        expect(log.read({}).entries[0]?.requestBody).toBe("[3 bytes]")
    })

    it("answers the newest lines oldest first, or the lines after a sequence, and filters", async () => {
        const { log } = await build()
        for (const vendor of ["a", "b", "a", "a"]) log.add(logDraft({ vendor }))

        expect(log.read({ limit: 2 })).toMatchObject({ entries: [{ sequence: 3 }, { sequence: 4 }], last: 4 })
        expect(log.read({ after: 1, limit: 2 })).toMatchObject({ entries: [{ sequence: 2 }, { sequence: 3 }], last: 3 })
        expect(log.read({ vendor: "a", after: 1 }).entries.map((line) => line.sequence)).toEqual([3, 4])
        expect(log.read({ kind: "webhook" })).toMatchObject({ entries: [], last: 4 })
    })

    it("keeps the last 2000 lines", async () => {
        const { log } = await build()
        for (let index = 0; index < 2001; index += 1) log.add(logDraft())

        const page = log.read({ limit: 3000 })

        expect(page.entries).toHaveLength(2000)
        expect(page.entries[0]?.sequence).toBe(2)
    })
})

describe("SimulationLog.clear", () => {
    it("drops the lines of one vendor and leaves the others, and the sequence goes on", async () => {
        const { log } = await build()
        addMixed(log)

        log.clear({ vendor: "sample" })
        log.add(logDraft())

        expect(log.read({}).entries.map((line) => [line.vendor, line.sequence])).toEqual([
            ["other", 5],
            ["sample", 6],
        ])
        expect(log.read({ after: 5 })).toMatchObject({ entries: [{ sequence: 6 }], last: 6 })
    })

    it("drops and reads the lines of one shop, and leaves those of the others", async () => {
        const { log } = await build()
        log.add(logDraft({ shop: "tiem-mau" }))
        log.add(logDraft({ shop: "second" }))
        log.add(logDraft({ shop: "" }))

        expect(log.read({ shop: "second" }).entries.map((line) => line.shop)).toEqual(["second"])
        log.clear({ shop: "second" })

        expect(log.read({}).entries.map((line) => line.shop)).toEqual(["tiem-mau", ""])
    })

    it("numbers the lines of one shop by themselves, so nothing tells of the calls of another", async () => {
        const { log } = await build()
        for (const shop of ["tiem-mau", "tiem-mau", "second", "", "tiem-mau"]) log.add(logDraft({ shop }))

        const first = log.read({ shop: "second" })
        for (const shop of ["tiem-mau", "", "tiem-mau"]) log.add(logDraft({ shop }))
        const idle = log.read({ shop: "second", after: first.last })
        log.add(logDraft({ shop: "second" }))
        const next = log.read({ shop: "second", after: idle.last })

        expect([sequencesOf(first), first.last]).toEqual([[1], 1])
        expect([sequencesOf(idle), idle.last]).toEqual([[], 1])
        expect([sequencesOf(next), next.last]).toEqual([[2], 2])
        expect(log.read({ shop: "nobody" })).toMatchObject({ entries: [], last: 0 })
        expect(log.read({}).last).toBe(9)
    })

    it("pages the lines of one shop both ways without a gap or a repeat, also after a reset of it", async () => {
        const { log } = await build()
        for (const shop of ["a", "b", "a", "a", "b", "a", "a"]) log.add(logDraft({ shop }))

        expect(sequencesOf(log.read({ shop: "a", limit: 2 }))).toEqual([4, 5])
        expect(sequencesOf(log.read({ shop: "a", limit: 2, before: 4 }))).toEqual([2, 3])
        expect(log.read({ shop: "a", limit: 2, after: 0 })).toMatchObject({ last: 2 })
        expect(log.read({ shop: "a", after: 2 })).toMatchObject({ last: 5 })
        log.clear({ shop: "a" })
        log.add(logDraft({ shop: "a" }))
        expect(sequencesOf(log.read({ shop: "a", after: 5 }))).toEqual([6])
        expect(sequencesOf(log.read({}))).toEqual([2, 5, 8])
    })

    it("finds a line by its id, for the shop that asks only when the line is its own", async () => {
        const { log } = await build()
        log.add(logDraft({ shop: "a" }))
        log.add(logDraft({ shop: "b" }))
        const [, other] = log.read({}).entries

        expect(log.read({ id: String(other?.id) }).entries).toEqual([other])
        expect(log.read({ id: String(other?.id), shop: "b" }).entries).toMatchObject([{ shop: "b", sequence: 1 }])
        expect(log.read({ id: String(other?.id), shop: "a" }).entries).toEqual([])
    })

    it("drops every line without a vendor", async () => {
        const { log } = await build()
        addMixed(log)

        log.clear()

        expect(log.read({})).toMatchObject({ entries: [], last: 5 })
    })
})

describe("SimulationLog.read", () => {
    it("names the run that counts the sequences, another one for each start", async () => {
        const { log: first } = await build({}, "a1")
        const { log: second } = await build({}, "b2")

        const { run } = first.read({})
        expect(run).not.toBe("")
        expect(first.read({ after: 3 }).run).toBe(run)
        expect(second.read({}).run).not.toBe(run)
    })
})

describe("SimulationLog search and failures", () => {
    it("searches the target without regard to case or accents, trimmed", async () => {
        const { log } = await build()
        addMixed(log)
        const barredD = String.fromCodePoint(0x110)
        log.add(logDraft({ target: `/${barredD}on-h${String.fromCodePoint(0xe0)}ng` }))

        expect(sequencesOf(log.read({ q: "  ORDERS " }))).toEqual([1, 2])
        expect(sequencesOf(log.read({ q: "don-hang" }))).toEqual([6])
        expect(sequencesOf(log.read({ q: "   " }))).toHaveLength(6)
    })

    it("takes %, _ and a backslash literally", async () => {
        const { log } = await build()
        addMixed(log)

        for (const q of ["%", "_", "\\", "100%_a\\b"]) expect(sequencesOf(log.read({ q }))).toEqual([1])
    })

    it("searches the target only, so a secret or a body is not found", async () => {
        const { log } = await build()
        log.add(logDraft({ target: `/cb?access_token=${KEY}`, requestBody: "needle-in-body" }))

        expect(log.read({ q: KEY }).entries).toEqual([])
        expect(log.read({ q: "supersecret" }).entries).toEqual([])
        expect(log.read({ q: "needle-in-body" }).entries).toEqual([])
        expect(sequencesOf(log.read({ q: "****9999" }))).toEqual([1])
    })

    it("answers only the failed lines: a failure, no answer, or a status from 400", async () => {
        const { log } = await build()
        addMixed(log)
        log.add(logDraft({ status: 400 }))

        expect(sequencesOf(log.read({ failed: true }))).toEqual([2, 3, 4, 6])
        expect(sequencesOf(log.read({ failed: false }))).toHaveLength(6)
    })

    it("joins the search and the failures with the vendor and the kind", async () => {
        const { log } = await build()
        addMixed(log)

        expect(sequencesOf(log.read({ q: "hooks", failed: true, kind: "webhook" }))).toEqual([3, 4])
        expect(sequencesOf(log.read({ q: "orders", failed: true }))).toEqual([2])
        expect(sequencesOf(log.read({ q: "pay", vendor: "other" }))).toEqual([5])
        expect(log.read({ q: "pay", vendor: "other", failed: true })).toMatchObject({ entries: [], last: 5 })
        expect(log.read({ q: "nothing" })).toMatchObject({ entries: [], last: 5 })
    })

    it("pages matches forwards and backwards without a skip or a repeat while lines arrive", async () => {
        const { log } = await build()
        const addPair = () => {
            log.add(logDraft({ target: "/hit" }))
            log.add(logDraft({ target: "/miss" }))
        }
        for (let index = 0; index < 4; index += 1) addPair()

        const newest = log.read({ q: "hit", limit: 2 })
        expect(newest).toMatchObject({ entries: [{ sequence: 5 }, { sequence: 7 }], last: 8 })
        addPair()

        expect(sequencesOf(log.read({ q: "hit", limit: 2, before: 5 }))).toEqual([1, 3])
        expect(log.read({ q: "hit", before: 1 })).toMatchObject({ entries: [], last: 0 })
        expect(log.read({ q: "hit", after: newest.last })).toMatchObject({ entries: [{ sequence: 9 }], last: 10 })

        const first = log.read({ q: "hit", after: 0, limit: 3 })
        expect(first).toMatchObject({ entries: [{ sequence: 1 }, { sequence: 3 }, { sequence: 5 }], last: 5 })
        addPair()
        expect(sequencesOf(log.read({ q: "hit", after: first.last }))).toEqual([7, 9, 11])
        expect(log.read({ q: "hit", after: 1, before: 7 })).toMatchObject({ entries: [{}, {}], last: 6 })
    })
})

describe("SimulationLog and a busy shop", () => {
    it("drops the oldest lines of the shop that has the most, and keeps those of the others", async () => {
        const { log } = await build()
        log.add(logDraft({ shop: "quiet", target: "/kept" }))
        for (let index = 0; index < 2001; index += 1) log.add(logDraft({ shop: "busy" }))

        expect(log.read({ shop: "quiet" }).entries).toMatchObject([{ target: "/kept" }])
        expect(log.read({ shop: "busy", limit: 3000 }).entries).toHaveLength(1999)
    })
})

describe("SimulationLog, where each person has their own shops", () => {
    const AN_SHOP = { ...BUILT_IN_SHOP, id: "an-1", ownerId: "an" }
    const BINH_SHOP = { ...BUILT_IN_SHOP, id: "binh-1", ownerId: "binh" }

    it("masks a line by the secrets of its own person, never by what another typed", async () => {
        const { log, store, activity } = await build()
        store.shops.mockReturnValue([BUILT_IN_SHOP, AN_SHOP, BINH_SHOP])
        store.connections.mockReturnValue([BUILT_IN_SHOP.id, "an-1", "binh-1"])
        store.secretValues.mockImplementation((ids) => (ids.includes("an-1") ? ["/_sim/"] : []))

        log.control("", "PATCH", "/_sim/shops/binh-1", { name: "status" }, "binh-1")
        log.add(logDraft({ shop: "", target: "/x?token=/_sim/" }))
        log.control("", "PATCH", "/_sim/shops/binh-1", {}, "binh-1")
        log.control("", "PATCH", "/_sim/shops/an-1", {}, "an-1")

        const targets = (shop: string): Array<string> => log.read({ shop }).entries.map(({ target }) => target)
        expect(targets("binh-1")).toEqual(["/_sim/shops/binh-1", "/_sim/shops/binh-1"])
        expect(targets("an-1")).toEqual(["****shops/an-1"])
        const told = activity.publish.mock.calls.map(([frame]) => frame).filter(({ type }) => type === "shops")
        expect(told.map(({ shop }) => shop)).toEqual(["binh-1", "binh-1", "an-1"])
        expect(log.mask("/_sim/", "binh-1")).toBe("/_sim/")
    })

    it("keeps the lines of persons when every line is dropped", async () => {
        const { log, store } = await build()
        store.personalShops.mockReturnValue([AN_SHOP])
        log.add(logDraft({}))
        log.add(logDraft({ shop: "an-1" }))

        log.clear()

        expect(log.read({}).entries.map(({ shop }) => shop)).toEqual(["an-1"])
    })
})

describe("SimulationLog and what a vendor adds", () => {
    it("masks what only the vendor knows for a secret, in the path, a body, a header and the note", async () => {
        const { log } = await build({ secretsIn: (text) => text.match(/key-in-path-\d+/g) ?? [] })

        log.add(
            logDraft({
                target: "/bot/key-in-path-1234/me",
                requestBody: "again key-in-path-1234",
                responseHeaders: { location: "/key-in-path-1234" },
                note: "key-in-path-1234 is old",
            }),
        )

        expect(log.read({}).entries[0]).toMatchObject({
            target: "/bot/****1234/me",
            requestBody: "again ****1234",
            responseHeaders: { location: "/****1234" },
            note: "****1234 is old",
        })
        expect(log.mask("http://app.test/key-in-path-9876", BUILT_IN_SHOP.id)).toBe("http://app.test/****9876")
    })

    it("has a note only on a line that was given one", async () => {
        const { log } = await build()

        log.add(logDraft())

        expect(log.read({}).entries[0]).not.toHaveProperty("note")
    })
})
