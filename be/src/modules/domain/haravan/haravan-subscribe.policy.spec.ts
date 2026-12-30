import { createHmac } from "node:crypto"
import { Test } from "@nestjs/testing"
import { RAW_SENDER } from "@modules/platform/http"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type ReceivingSender,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { HARAVAN_VENDOR } from "./haravan-vendor.policy"

const SUBJECT: unique symbol = Symbol("haravan.subscribe.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => HARAVAN_VENDOR }, ...simulationProviders(HARAVAN_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof HARAVAN_VENDOR>(SUBJECT))
    return { sim, sender: moduleRef.get<ReceivingSender>(RAW_SENDER) }
}

/** An app that answers the challenge of a probe when the verify token is its own. */
const answerChallenges = (sender: ReceivingSender, expected: string): void => {
    const deliver = sender.send.bind(sender)
    jest.spyOn(sender, "send").mockImplementation(async (request) => {
        const answer = await deliver(request)
        const query = new URL(request.url).searchParams
        const challenge = query.get("hub.challenge")
        if (request.method !== "GET" || challenge === null) return answer
        return {
            ...answer,
            status: [expected].includes(query.get("hub.verify_token") ?? "") ? 200 : 401,
            body: challenge,
        }
    })
}

const headers = (sim: SimulationHarness) => ({ authorization: `Bearer ${sim.settings.values.accessToken ?? ""}` })

const listed = async (sim: SimulationHarness): Promise<number> => {
    const { json } = await sim.call("GET", "/api/subscribe", { headers: headers(sim) })
    return isRecord(json) && Array.isArray(json.data) ? json.data.length : -1
}

const hmac = (secret: string, body: Buffer): string => createHmac("sha256", secret).update(body).digest("base64")

afterEach(stopSimulations)

describe("HARAVAN_SUBSCRIBE_ROUTES", () => {
    it("refuses a callback that does not answer the challenge", async () => {
        const { sim, sender } = await build()
        answerChallenges(sender, "another-token")
        const made = await sim.call("POST", "/api/subscribe", { headers: headers(sim), json: {} })
        const count = await listed(sim)
        await sim.close()
        expect([made.status, count]).toEqual([422, 0])
    })

    it("signs with the app secret while subscribed and with the shop's secret after", async () => {
        const { sim, sender } = await build()
        await sim.configure({ verifyToken: "verify-me" })
        answerChallenges(sender, "verify-me")
        const made = await sim.call("POST", "/api/subscribe", { headers: headers(sim), json: {} })
        const count = await listed(sim)
        await sim.act("confirm", { orderId: 1_900_000_001 })
        await sim.call("DELETE", "/api/subscribe", { headers: headers(sim) })
        await sim.act("ship", { orderId: 1_900_000_001 })
        const { appSecret = "", webhookSecret = "" } = sim.settings.values
        await sim.close()
        const [subscribed, after] = sim.received.filter(({ method }) => method === "POST")
        const signature = (notice: typeof subscribed) => notice?.headers["x-haravan-hmacsha256"]
        const bytes = (notice: typeof subscribed) => notice?.rawBody ?? Buffer.alloc(0)
        expect([made.status, made.json, count]).toEqual([200, { error: false }, 10])
        expect(signature(subscribed)).toBe(hmac(appSecret, bytes(subscribed)))
        expect(signature(after)).toBe(hmac(webhookSecret, bytes(after)))
    })

    it("drops the subscription when a notice fails its last try", async () => {
        const { sim, sender } = await build()
        await sim.configure({ verifyToken: "verify-me" })
        answerChallenges(sender, "verify-me")
        await sim.call("POST", "/api/subscribe", { headers: headers(sim), json: {} })
        sim.reply(500)
        await sim.act("confirm", { orderId: 1_900_000_001 })
        await Array.from({ length: 19 }).reduce<Promise<void>>(
            (previous) => previous.then(() => sim.forward(12_000_000)),
            Promise.resolve(),
        )
        const count = await listed(sim)
        await sim.close()
        expect(count).toBe(0)
    })
})
