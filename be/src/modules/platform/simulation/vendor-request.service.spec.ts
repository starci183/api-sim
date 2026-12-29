import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import type { InboundAnswer } from "@modules/platform/http"
import type { SimulationRequest, SimulationResponse } from "./simulation.contracts"
import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, FakeClock, mock } from "@starci/jest-preset"
import { simulationOptionsBase, simulationVendor, vendorRecord } from "@tests/fixtures/builders/simulation.builder"
import { CLOCK } from "@modules/platform/clock"
import type { InboundCall } from "@modules/platform/http"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { TIMER, type Timer } from "@modules/platform/retry"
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

const build = async (overrides: Partial<SimulationOptions> = {}) => {
    const handle = jest
        .fn<SimulationResponse, [SimulationRequest]>()
        .mockReturnValue({ status: 200, json: { done: true } })
    const vendor = simulationVendor({
        routes: [
            { method: "GET", pattern: "/things/:id", access: "token", handle },
            { method: "GET", pattern: "/sign-in", access: "open", handle },
        ],
    })
    const record = vendorRecord()
    const registry = mock<VendorRegistryService>()
    const store = mock<SimulationStoreService>()
    const contexts = mock<SimulationContextsService>()
    const log = mock<SimulationLogService>()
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
            { provide: SimulationContextsService, useValue: contexts },
            { provide: SimulationLogService, useValue: log },
        ],
    }).compile()
    return { subject: moduleRef.get(VendorRequestsService), record, handle, log, logger, timer }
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
