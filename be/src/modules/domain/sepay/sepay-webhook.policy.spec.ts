import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { SEPAY_WEBHOOK } from "./sepay-webhook.policy"
import { SEPAY_VENDOR } from "./sepay-vendor.policy"

const app = (retryOnServerError: string) => ({ webhookUrl: "", values: { retryOnServerError } })

const SUBJECT: unique symbol = Symbol("sepay.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SEPAY_VENDOR }, ...simulationProviders(SEPAY_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof SEPAY_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the SePay webhook", () => {
    it("accepts 200 and 201 with success true only", () => {
        for (const status of [200, 201])
            expect(SEPAY_WEBHOOK.judge({ status, body: '{"success": true}' }, app("false"))).toEqual({ ok: true })
        for (const body of ["OK", '{"success": "true"}', "null", ""])
            expect(SEPAY_WEBHOOK.judge({ status: 200, body }, app("true"))).toEqual({
                ok: false,
                failure: "body",
                retry: false,
            })
    })

    it("retries a status outside 2xx only when the option is on", () => {
        const failed = (status: number, option: string) =>
            SEPAY_WEBHOOK.judge({ status, body: '{"success": true}' }, app(option))

        expect(failed(500, "true")).toEqual({ ok: false, failure: "status", retry: true })
        expect(failed(500, "false")).toEqual({ ok: false, failure: "status", retry: false })
        expect(failed(204, "true")).toEqual({ ok: false, failure: "status", retry: false })
    })

    it("sends the API key, or nothing, by the auth mode", async () => {
        const sim = await build()
        await sim.act("transfers", { amount: 1000, content: "DH1" })
        await sim.configure({ authMode: "none" })
        await sim.act("transfers", { amount: 1000, content: "DH2" })

        const [keyed, plain] = sim.received
        expect(keyed?.headers.authorization).toBe(`Apikey ${sim.settings.values.webhookApiKey}`)
        expect(plain?.headers.authorization).toBeUndefined()
        expect(plain?.headers["x-sepay-signature"]).toBeUndefined()
        await sim.close()
    })

    it("records a 200 with another body as a body failure and does not send it again", async () => {
        const sim = await build()
        sim.reply(200, "OK")

        await sim.act("transfers", { amount: 1000, content: "DH1" })
        await sim.forward(3_600_000)

        const [delivery] = (await sim.view()).deliveries
        expect(delivery).toMatchObject({ state: "failed", attempts: [{ failure: "body" }] })
        expect(sim.received).toHaveLength(1)
        await sim.close()
    })
})
