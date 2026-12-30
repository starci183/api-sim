import { noActionInput } from "@modules/platform/simulation-vendor"
import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { simulationVendor } from "@tests/fixtures/builders/simulation.builder"

/** The safety rules of plan section 7, proven on a running engine. */

const SUBJECT: unique symbol = Symbol("simulation.host-guard.safety")

const vendor = () =>
    simulationVendor({
        routes: [
            {
                method: "POST",
                pattern: "/things",
                access: "token",
                handle: (request, context) => ({
                    status: 200,
                    json: {
                        access_token: "at_issued_secret_5555",
                        delivery: context.emit({ type: "thing.made", payload: { echo: request.rawBody.toString() } }),
                    },
                }),
            },
        ],
    })

/** A harness over a module of the engine's own services. */
const start = async (served: ReturnType<typeof simulationVendor>) => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => served }, ...simulationProviders(served)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<ReturnType<typeof simulationVendor>>(SUBJECT))
}

afterEach(stopSimulations)

describe("safety", () => {
    it("serves this machine and refuses a foreign Host", async () => {
        const sim = await start(vendor())

        const own = await sim.call("POST", "/things")
        const foreign = await sim.call("POST", "/things", { headers: { host: "evil.example" } })
        await sim.close()

        expect(sim.origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
        expect(own.status).toBe(200)
        expect(foreign.status).toBe(403)
        expect(sim.received).toHaveLength(1)
    })

    it.each(["https://api.vendor.example.com/hook", "http://10.255.255.1/hook", "http://[::]:1/hook"])(
        "never sends a webhook to %s",
        async (url) => {
            const sim = await start(
                simulationVendor({
                    actions: [
                        {
                            name: "poke",
                            summary: "Emits.",
                            input: noActionInput,
                            example: {},
                            run: (_input, context) => ({
                                deliveryIds: [context.emit({ type: "poked", payload: {}, url }) ?? ""],
                                result: null,
                            }),
                        },
                    ],
                }),
            )

            await expect(sim.configure({})).resolves.toBeUndefined()
            await sim.act("poke", {})
            await sim.forward(3_600_000)
            const { deliveries } = await sim.view()
            await sim.close()

            expect(deliveries).toMatchObject([{ state: "failed", attempts: [{ failure: "refused", status: null }] }])
            expect(deliveries[0]?.attempts).toHaveLength(1)
        },
    )

    it("masks keys and tokens in the whole log, webhooks included", async () => {
        const sim = await start(vendor())
        const apiKey = sim.settings.values.apiKey ?? ""

        await sim.call("POST", "/things", {
            headers: { authorization: "Bearer bearer_secret_1111", access_token: "header_secret_2222" },
            form: { client_secret: "form_secret_3333", code_verifier: "verifier_secret_4444", note: apiKey },
            query: { session_token: "query_secret_6666" },
        })
        const written = JSON.stringify(await sim.log())
        await sim.close()

        expect(apiKey).toMatch(/^key_[0-9a-f]{8}$/)
        expect(written).toContain("****1111")
        for (const secret of [
            apiKey,
            "bearer_secret_1111",
            "header_secret_2222",
            "form_secret_3333",
            "verifier_secret_4444",
            "query_secret_6666",
            "at_issued_secret_5555",
        ])
            expect(written).not.toContain(secret)
        expect(sim.received[0]?.headers.authorization).toBe(`Apikey ${apiKey}`)
    })
})
