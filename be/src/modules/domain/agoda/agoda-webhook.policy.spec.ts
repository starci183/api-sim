import { Test } from "@nestjs/testing"
import { memberOf } from "@tests/fixtures/builders/agoda.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.webhook.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => AGODA_VENDOR }, ...simulationProviders(AGODA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof AGODA_VENDOR>(SUBJECT))
}

/** A simulator whose app has a token endpoint of its own. */
const configured = async () => {
    const sim = await build()
    await sim.configure({
        hookTokenUrl: `${sim.webhookUrl}/token`,
        hookClientId: "agoda",
        hookClientSecret: "the-secret",
    })
    return sim
}

afterEach(stopSimulations)

describe("the message push of Agoda", () => {
    it("asks the app for a token and sends the new message with it", async () => {
        const sim = await configured()
        sim.reply(200, '{"access_token":"given-token","token_type":"Bearer"}')

        await sim.act("messages", { bookingId: "800900100", text: "Is there parking?" })

        const [asked, pushed] = sim.received
        expect([asked?.path, asked?.headers["content-type"]]).toEqual([
            "/webhook/token",
            "application/x-www-form-urlencoded",
        ])
        expect(new URLSearchParams(asked?.body).get("grant_type")).toBe("client_credentials")
        expect([pushed?.path, pushed?.headers.authorization]).toEqual(["/webhook", "Bearer given-token"])
        const body: unknown = await new Response(pushed?.body).json()
        expect(body).toMatchObject({
            metadata: { type: "MESSAGING_API_NEW_MESSAGE", payload_version: "1.0" },
            payload: {
                content: "Is there parking?",
                sender: { participant_type: "guest" },
                conversation: { property_id: "5550001", conversation_reference: "800900100" },
            },
        })
        expect(JSON.stringify(await sim.log())).not.toContain("the-secret")
        await sim.close()
    })

    it("sends no message while the app gives no token", async () => {
        const sim = await configured()
        sim.reply(200, "{}")

        await sim.act("messages", { bookingId: "800900100", text: "Hello" })

        expect(sim.received.map(({ path }) => path)).toEqual(["/webhook/token"])
        await sim.close()
    })

    it("tries again after a refusal and keeps the same body", async () => {
        const sim = await build()
        sim.reply(500, "no")

        const { result } = await sim.act("messages", { bookingId: "800900100", text: "Hello" })
        await sim.forward(15_000)

        expect(sim.received).toHaveLength(2)
        expect(sim.received[1]?.body).toBe(sim.received[0]?.body)
        expect(String(memberOf(result, "deliveryId"))).toMatch(/^dlv_[0-9a-f]{16}$/)
        await sim.close()
    })
})
