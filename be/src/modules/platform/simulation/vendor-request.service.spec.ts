import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import type { InboundAnswer } from "@modules/platform/http"
import type { SimulationRequest, SimulationResponse, SimulationVendor } from "@modules/platform/simulation-vendor"
import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, FakeClock, mock } from "@starci/jest-preset"
import {
    withOneShop,
    simulationOptionsBase,
    simulationVendor,
    vendorRecord,
} from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import type { InboundCall } from "@modules/platform/http"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { TIMER, type Timer } from "@modules/platform/retry"
import { ShopPicturesService } from "./shop-picture.service"
import { SimulationContextsService } from "./simulation-context.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { VendorRequestsService } from "./vendor-request.service"

const call = (target: string, host = "127.0.0.1:4911"): InboundCall => ({
    method: "GET",
    target,
    headers: { host },
    rawBody: Buffer.alloc(0),
})

const build = async (overrides: Partial<SimulationOptions> = {}, owns: SimulationVendor["owns"] = () => true) => {
    const handle = jest
        .fn<SimulationResponse, [SimulationRequest]>()
        .mockReturnValue({ status: 200, json: { done: true } })
    const vendor = simulationVendor({
        owns,
        routes: [
            { method: "GET", pattern: "/things/:id", access: "token", handle },
            { method: "GET", pattern: "/sign-in", access: "open", handle },
        ],
    })
    const record = vendorRecord()
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    withOneShop(store)
    const contexts = mock<SimulationContextsService>()
    const log = mock<SimulationLogService>()
    const pictures = mock<ShopPicturesService>()
    const logger = mock<Logger>()
    const timer = mock<Timer>()
    registry.get.mockReturnValue(vendor)
    store.vendor.mockReturnValue(record)
    timer.schedule.mockImplementation((callback) => {
        callback()
        return jest.fn()
    })
    const moduleRef = await Test.createTestingModule({
        providers: [
            VendorRequestsService,
            {
                provide: SIMULATION_OPTIONS,
                useValue: builder<SimulationOptions>(simulationOptionsBase)({ slowDelayMs: 7, ...overrides }),
            },
            { provide: CLOCK, useValue: new FakeClock() },
            { provide: TIMER, useValue: timer },
            { provide: LOGGER, useValue: logger },
            { provide: VendorRegistryService, useValue: registry },
            { provide: SimulationStoreService, useValue: store },
            { provide: ShopPicturesService, useValue: pictures },
            { provide: SimulationContextsService, useValue: contexts },
            { provide: SimulationLogService, useValue: log },
        ],
    }).compile()
    return {
        subject: moduleRef.get(VendorRequestsService),
        record,
        store,
        contexts,
        pictures,
        handle,
        log,
        logger,
        timer,
    }
}

const bodyOf = async (answer: Promise<InboundAnswer>) => {
    const { status, body } = await answer
    return [status, body.toString("utf8")]
}

describe("VendorRequests", () => {
    it("runs the matched handler with its params and query, and logs the call", async () => {
        const { subject, handle, log } = await build()

        const answer = await subject.handle("sample", call("/things/7?full=1"))

        expect(answer.headers).toEqual({ "content-type": "application/json; charset=utf-8" })
        expect(answer.body.toString()).toBe('{"done":true}')
        expect(handle.mock.calls[0]?.[0].params).toEqual({ id: "7" })
        expect(handle.mock.calls[0]?.[0].query.get("full")).toBe("1")
        expect(log.add).toHaveBeenCalledWith(expect.objectContaining({ kind: "api", target: "/things/7?full=1" }))
    })

    it("refuses a foreign Host before any handler", async () => {
        const { subject, handle } = await build()

        const answer = await subject.handle("sample", call("/things/7", "evil.example"))

        expect(answer.status).toBe(403)
        expect(answer.headers["content-type"]).toBe("text/plain")
        expect(handle).not.toHaveBeenCalled()
    })

    it("accepts the vendor's own real host", async () => {
        const { subject } = await build()

        await expect(subject.handle("sample", call("/things/7", "api.vendor.example.com"))).resolves.toMatchObject({
            status: 200,
        })
    })

    it("answers the vendor's not-found and server-error shapes", async () => {
        const { subject, handle, logger } = await build()
        handle.mockImplementation(() => {
            throw new SimulationError({ code: SimulationErrorCode.NotReady, params: { message: "handler broke" } })
        })

        await expect(bodyOf(subject.handle("sample", call("/none")))).resolves.toEqual([404, '{"error":"unknown"}'])
        await expect(bodyOf(subject.handle("sample", call("/things/1")))).resolves.toEqual([500, '{"error":"server"}'])
        expect(logger.error).toHaveBeenCalledTimes(1)
    })

    it("fails before the handler runs, or after it did the job", async () => {
        const { subject, record, handle } = await build()

        record.mode = { mode: "error", errorKind: "before", remaining: 1 }
        await expect(subject.handle("sample", call("/things/1"))).resolves.toMatchObject({ status: 500 })
        expect(handle).not.toHaveBeenCalled()
        expect(record.mode.mode).toBe("normal")

        record.mode = { mode: "error", errorKind: "after", remaining: 1 }
        await expect(subject.handle("sample", call("/things/1"))).resolves.toMatchObject({ status: 500 })
        expect(handle).toHaveBeenCalledTimes(1)
    })

    it("answers the expired token on token routes only, once per use", async () => {
        const { subject, record } = await build()
        record.mode = { mode: "expired", errorKind: "before", remaining: 1 }

        await expect(subject.handle("sample", call("/sign-in"))).resolves.toMatchObject({ status: 200 })
        await expect(subject.handle("sample", call("/things/1"))).resolves.toMatchObject({ status: 401 })
        await expect(subject.handle("sample", call("/things/1"))).resolves.toMatchObject({ status: 200 })
    })

    it("waits the injected delay in slow mode", async () => {
        const { subject, record, timer } = await build()
        record.mode = { mode: "slow", errorKind: "before", remaining: null }

        await subject.handle("sample", call("/things/1"))

        expect(timer.schedule).toHaveBeenCalledWith(expect.any(Function), 7)
    })
})

describe("VendorRequests for a picture on a page", () => {
    it("answers a picture a page shows without a log line and without spending the mode", async () => {
        const { subject, record, log } = await build()
        const mode = { mode: "error", errorKind: "before", remaining: 1 } as const
        record.mode = mode
        const plain = call("/things/1")

        await expect(
            subject.handle("sample", { ...plain, headers: { ...plain.headers, "sec-fetch-dest": "image" } }),
        ).resolves.toMatchObject({ status: 200 })
        expect(record.mode).toEqual(mode)
        expect(log.add).not.toHaveBeenCalled()
        await expect(subject.handle("sample", plain)).resolves.toMatchObject({ status: 500 })
        expect(log.add).toHaveBeenCalledTimes(1)
    })
})

describe("VendorRequests with two shops", () => {
    const twoShops = async (owns: SimulationVendor["owns"]) => {
        const built = await build({}, owns)
        const other = vendorRecord({ settings: { webhookUrl: "", values: { apiKey: "other" } } })
        built.store.connections.mockReturnValue(["tiem-mau", "second"])
        built.store.vendor.mockImplementation((_vendor, connection) => (connection === "second" ? other : built.record))
        return { ...built, other }
    }

    it("knows the shop of a call written with a closing slash", async () => {
        const { subject, log } = await twoShops(
            ({ path, query }, { settings }) =>
                path === "/sign-in" && Object.values(settings.values).includes(query.get("key") ?? ""),
        )

        await subject.handle("sample", call("/sign-in/?key=other"))

        expect(log.add).toHaveBeenCalledWith(expect.objectContaining({ shop: "second", target: "/sign-in/?key=other" }))
    })

    it("answers with the data and the mode of the shop whose key the call carries, and names it in the log", async () => {
        const { subject, contexts, log, other } = await twoShops(({ query }, { settings }) =>
            Object.values(settings.values).includes(query.get("key") ?? ""),
        )
        other.mode = { mode: "error", errorKind: "before", remaining: 1 }

        const first = await subject.handle("sample", call("/things/1?key=key_example"))
        const failed = await subject.handle("sample", call("/things/1?key=other"))
        await subject.handle("sample", call("/things/1?key=other"))

        expect([first.status, failed.status]).toEqual([200, 500])
        expect(contexts.of.mock.calls).toEqual([
            ["sample", "tiem-mau"],
            ["sample", "second"],
        ])
        expect(log.add.mock.calls.map(([line]) => line.shop)).toEqual(["tiem-mau", "second", "second"])
    })

    it("leaves a call with unknown credentials to the first shop's refusal and gives its line to no shop", async () => {
        const { subject, contexts, log } = await twoShops(() => false)

        await subject.handle("sample", call("/things/1?key=nobody"))

        expect(contexts.of).toHaveBeenCalledWith("sample", "tiem-mau")
        expect(log.add).toHaveBeenCalledWith(expect.objectContaining({ shop: "" }))
    })

    it("treats a call too broken to tell as nobody's instead of failing", async () => {
        const { subject, log } = await twoShops(() => {
            throw new SimulationError({ code: SimulationErrorCode.InputInvalid, params: { message: "Broken." } })
        })

        await expect(subject.handle("sample", call("/things/1"))).resolves.toMatchObject({ status: 200 })
        expect(log.add).toHaveBeenCalledWith(expect.objectContaining({ shop: "" }))
    })
})

describe("VendorRequests for the pictures of a shop", () => {
    it("serves a kept picture as a picture, and nothing for an unknown one", async () => {
        const { subject, pictures } = await build()
        pictures.find.mockResolvedValueOnce({ type: "image/png", bytes: Buffer.from("png") }).mockResolvedValue(null)

        await expect(subject.handle("sample", call("/_pictures/abc"))).resolves.toMatchObject({
            status: 200,
            headers: { "content-type": "image/png", "x-content-type-options": "nosniff" },
        })
        await expect(subject.handle("sample", call("/_pictures/none"))).resolves.toMatchObject({ status: 404 })
        expect(pictures.find.mock.calls).toEqual([["abc"], ["none"]])
    })
})

describe("VendorRequests behind a public domain", () => {
    it("accepts its own public name and not the one of another vendor", async () => {
        const { subject } = await build({ vendorDomain: "sim.example.com" })

        const own = await subject.handle("sample", call("/things/7", "sample.sim.example.com"))
        const other = await subject.handle("sample", call("/things/7", "other.sim.example.com"))

        expect([own.status, other.status]).toEqual([200, 403])
    })
})

describe("VendorRequests notes", () => {
    it("keeps the vendor's note for the log and never sends it", async () => {
        const { subject, handle, log } = await build()
        handle.mockReturnValue({ status: 404, json: { done: false }, note: "Not simulated." })

        const answer = await subject.handle("sample", call("/things/7"))

        expect(answer).toEqual({
            status: 404,
            headers: { "content-type": "application/json; charset=utf-8" },
            body: Buffer.from('{"done":false}'),
        })
        expect(log.add).toHaveBeenCalledWith(expect.objectContaining({ status: 404, note: "Not simulated." }))
    })
})
