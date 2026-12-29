import type { SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import {
    withOneShop,
    simulationOptionsBase,
    simulationVendor,
    storedDelivery,
    vendorRecord,
} from "@tests/fixtures/builders/simulation.builder"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { TIMER, type Timer } from "@modules/platform/retry"
import { SIM_ACTIVITY, type SimActivityService } from "@modules/platform/sim-activity"
import { SimulationErrorCode } from "./errors/simulation.error"
import { RandomHexService } from "./random-hex.service"
import { SimulatedClockService } from "./simulated-clock.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import type { SimulationContext, SimulationWebhookOutcome } from "@modules/platform/simulation-vendor"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookAttemptService, type Tried } from "./webhook-attempt.service"
import { WebhookSenderService } from "./webhook-sender.service"

const HOOK = "http://127.0.0.1:3000/hook"
const attempt = { number: 1, at: "2026-01-01T00:00:00.000Z", status: 200, durationMs: 1, responseBody: "" }
const accepted: Tried = {
    attempt: { ...attempt, failure: null },
    verdict: { ok: true },
    receipt: { status: 200, body: "taken" },
}
const rejected: Tried = {
    attempt: { ...attempt, status: 500, failure: "status" },
    verdict: { ok: false, failure: "status", retry: true },
    receipt: { status: 500, body: "" },
}

const build = async () => {
    const record = vendorRecord({ settings: { webhookUrl: HOOK, values: {} } })
    const store = mock<SimulationStoreService>()
    withOneShop(store)
    const registry = mock<VendorRegistryService>()
    const clock = mock<SimulatedClockService>()
    const hex = mock<RandomHexService>()
    const webhook = mock<WebhookAttemptService>()
    const timer = mock<Timer>()
    const activity = mock<SimActivityService>()
    store.vendor.mockReturnValue(record)
    registry.get.mockReturnValue(simulationVendor())
    registry.all.mockReturnValue([simulationVendor()])
    clock.now.mockReturnValue(new Date("2026-01-01T00:00:00.000Z"))
    clock.schedule.mockReturnValue(7)
    hex.of.mockReturnValue("abc")
    webhook.send.mockResolvedValue(accepted)
    timer.schedule.mockImplementation((callback) => {
        callback()
        return jest.fn()
    })
    const moduleRef = await Test.createTestingModule({
        providers: [
            WebhookSenderService,
            {
                provide: SIMULATION_OPTIONS,
                useValue: builder<SimulationOptions>(simulationOptionsBase)({ slowDelayMs: 7 }),
            },
            { provide: TIMER, useValue: timer },
            { provide: LOGGER, useValue: mock<Logger>() },
            { provide: SimulationStoreService, useValue: store },
            { provide: VendorRegistryService, useValue: registry },
            { provide: SimulatedClockService, useValue: clock },
            { provide: RandomHexService, useValue: hex },
            { provide: WebhookAttemptService, useValue: webhook },
            { provide: SIM_ACTIVITY, useValue: activity },
        ],
    }).compile()
    /** Where the deliveries stood, in the order it was told. */
    const stages = () =>
        activity.publish.mock.calls.flatMap(([frame]) =>
            frame.type === "delivery" ? [[frame.stage, frame.attempt, frame.status]] : [],
        )
    return { store, sender: moduleRef.get(WebhookSenderService), record, clock, webhook, timer, registry, stages }
}

const event = { type: "thing.made", payload: { id: 1 } }

describe("WebhookSender", () => {
    it("queues nothing without an address", async () => {
        const { sender, record } = await build()
        record.settings = { webhookUrl: "", values: {} }

        expect(sender.emit("sample", event)).toBeNull()
        expect(record.deliveries).toEqual([])
    })

    it("serialises once, sends to the event's own address first and ends delivered", async () => {
        const { sender, record, webhook } = await build()

        const id = sender.emit("sample", { ...event, url: "http://127.0.0.1:1/own" })
        await sender.settled()

        expect(id).toBe("dlv_abc")
        expect(webhook.send).toHaveBeenCalledTimes(1)
        expect(record.deliveries[0]).toMatchObject({
            url: "http://127.0.0.1:1/own",
            body: Buffer.from('{"id":1}').toString("base64"),
            state: "delivered",
        })
    })

    it("sends one delivery twice in duplicate mode and spends the mode", async () => {
        const { sender, record, webhook } = await build()
        record.mode = { mode: "duplicate", errorKind: "before", remaining: 1 }

        sender.emit("sample", event)
        await sender.settled()

        expect(webhook.send.mock.calls.map(([delivery]) => delivery.id)).toEqual(["dlv_abc", "dlv_abc"])
        expect(record.deliveries).toHaveLength(1)
        expect(record.mode.mode).toBe("normal")
    })

    it("waits the injected delay in slow mode", async () => {
        const { sender, record, timer } = await build()
        record.mode = { mode: "slow", errorKind: "before", remaining: null }

        sender.emit("sample", event)
        await sender.settled()

        expect(timer.schedule).toHaveBeenCalledWith(expect.any(Function), 7)
    })
})

describe("WebhookSender and those who follow the simulator", () => {
    it("tells that a webhook is on its way before the app answers, and what came of it after", async () => {
        const { sender, webhook, stages } = await build()
        let answer: (tried: Tried) => void = () => undefined
        webhook.send.mockReturnValueOnce(
            new Promise((resolve) => {
                answer = resolve
            }),
        )

        sender.emit("sample", event)
        await Promise.resolve()
        const whileWaiting = stages()
        answer(accepted)
        await sender.settled()

        expect(whileWaiting).toEqual([["sending", 1, null]])
        expect(stages()).toEqual([
            ["sending", 1, null],
            ["answered", 1, 200],
        ])
    })

    it("tells of a retry that waits, of each later try and of the one given up", async () => {
        const { sender, webhook, clock, stages } = await build()
        webhook.send.mockResolvedValue(rejected)

        sender.emit("sample", event)
        await sender.settled()
        await clock.schedule.mock.calls[0]?.[1]()
        sender.dropRetries("sample", "tiem-mau")

        expect(stages()).toEqual([
            ["sending", 1, null],
            ["waiting", 1, 500],
            ["sending", 2, null],
            ["waiting", 2, 500],
            ["failed", 2, 500],
        ])
    })
})

describe("WebhookSender retries", () => {
    it("retries on the simulated clock with the vendor's schedule, then gives up", async () => {
        const { sender, record, clock, webhook } = await build()
        webhook.send.mockResolvedValue(rejected)

        sender.emit("sample", event)
        await sender.settled()
        expect(record.deliveries[0]).toMatchObject({ state: "waiting", nextAttemptAt: "2026-01-01T00:01:00.000Z" })
        await clock.schedule.mock.calls[0]?.[1]()
        await clock.schedule.mock.calls[1]?.[1]()

        expect(clock.schedule.mock.calls.map(([delay, , owner]) => [delay, owner])).toEqual([
            [60_000, "sample/tiem-mau"],
            [120_000, "sample/tiem-mau"],
        ])
        expect(record.deliveries[0]).toMatchObject({ state: "failed", nextAttemptAt: null })
        expect(webhook.send).toHaveBeenCalledTimes(3)
    })

    it("tells the vendor the number of each planned try, and what the event was when it happened", async () => {
        const { sender, clock, webhook, registry } = await build()
        const bodies: Array<string> = []
        webhook.send.mockImplementation((delivery) => {
            bodies.push(Buffer.from(delivery.body, "base64").toString("utf8"))
            return Promise.resolve(rejected)
        })
        const serialize = (payload: unknown, attempt: number) => Buffer.from(JSON.stringify({ payload, attempt }))
        const { webhook: policy } = simulationVendor()
        registry.get.mockReturnValue(simulationVendor({ webhook: policy && { ...policy, serialize } }))
        const payload = { total: 1 }

        sender.emit("sample", { ...event, payload })
        await sender.settled()
        payload.total = 2
        await clock.schedule.mock.calls[0]?.[1]()

        expect(bodies).toEqual(['{"payload":{"total":1},"attempt":1}', '{"payload":{"total":1},"attempt":2}'])
    })

    it("queues nothing for a vendor that sends no webhooks", async () => {
        const { sender, record, registry } = await build()
        registry.get.mockReturnValue(simulationVendor({ webhook: null }))

        expect(sender.emit("sample", { ...event, url: "http://127.0.0.1:1/own" })).toBeNull()
        expect(record.deliveries).toEqual([])
    })

    it("waits a sixtieth at fast speed", async () => {
        const { sender, record, clock, webhook } = await build()
        record.retrySpeed = "fast"
        webhook.send.mockResolvedValue(rejected)

        sender.emit("sample", event)
        await sender.settled()

        expect(clock.schedule.mock.calls[0]?.[0]).toBe(1000)
    })

    it("replays now, cancels the waiting retry on success and refuses an unknown id", async () => {
        const { sender, webhook, clock } = await build()
        webhook.send.mockResolvedValueOnce(rejected)
        sender.emit("sample", event)
        await sender.settled()

        await expect(sender.replay("dlv_abc")).resolves.toMatchObject({ state: "delivered", attempts: [{}, {}] })
        expect(clock.cancel).toHaveBeenCalledWith(7)
        await expect(sender.replay("none")).rejects.toMatchObject({ code: SimulationErrorCode.NotFound })
    })
})

describe("WebhookSender and a vendor that hears of its tries", () => {
    /** A sender whose vendor keeps every outcome it is told. */
    const listening = async () => {
        const built = await build()
        const heard: Array<SimulationWebhookOutcome> = []
        const context = mock<SimulationContext<unknown>>()
        const told: Array<unknown> = []
        built.registry.get.mockReturnValue(
            simulationVendor({
                webhookTried: (outcome, given) => {
                    heard.push(outcome)
                    told.push(given)
                },
            }),
        )
        built.sender.useContexts(() => context)
        return { ...built, heard, told, context }
    }

    it("tells the event, the app's own words and whether a retry follows", async () => {
        const { sender, heard, told, context, clock, webhook } = await listening()
        webhook.send.mockResolvedValueOnce(rejected)

        sender.emit("sample", event)
        await sender.settled()
        await clock.schedule.mock.calls[0]?.[1]()

        expect(heard).toEqual([
            { event, verdict: rejected.verdict, receipt: { status: 500, body: "" }, isLast: false },
            { event, verdict: { ok: true }, receipt: { status: 200, body: "taken" }, isLast: true },
        ])
        expect(told[0]).toBe(context)
    })

    it("tells of both copies in duplicate mode, and of a replay", async () => {
        const { sender, record, heard } = await listening()
        record.mode = { mode: "duplicate", errorKind: "before", remaining: 1 }

        sender.emit("sample", event)
        await sender.settled()
        await sender.replay("dlv_abc")

        expect(heard).toHaveLength(3)
    })

    it("tells nothing once the shop is deleted while the app answers", async () => {
        const { sender, heard, webhook, store } = await listening()
        webhook.send.mockImplementationOnce(() => {
            store.has.mockReturnValue(false)
            return Promise.resolve(rejected)
        })

        sender.emit("sample", event)
        await sender.settled()

        expect(heard).toEqual([])
    })
})

describe("WebhookSender.dropRetries", () => {
    it("fails what waits, cancels its retry and leaves the rest", async () => {
        const { sender, record, clock, webhook } = await build()
        webhook.send.mockResolvedValue(rejected)
        sender.emit("sample", event)
        await sender.settled()
        record.deliveries = [...record.deliveries, storedDelivery({ id: "dlv_2", state: "sending" })]

        sender.dropRetries("sample", "tiem-mau")

        expect(record.deliveries.map(({ state, nextAttemptAt }) => [state, nextAttemptAt])).toEqual([
            ["failed", null],
            ["sending", null],
        ])
        expect(clock.cancel).toHaveBeenCalledWith(7)
    })
})
