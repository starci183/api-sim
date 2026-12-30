import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"
import { mock } from "@starci/jest-preset"
import { kiotvietWords } from "./kiotviet-words.policy"
import { Test } from "@nestjs/testing"
import { SECRET_TEXT, connectedHeaders, member, register } from "@tests/fixtures/builders/kiotviet.builder"
import { kiotvietTried } from "./kiotviet-hook.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.hook.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

const webhook = (Type: string, Url: string, Secret: string = SECRET_TEXT) => ({ Webhook: { Type, Url, Secret } })

afterEach(stopSimulations)

describe("/webhooks", () => {
    it("registers, lists without the secret and takes a registration away", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        const made = await sim.call("POST", "/webhooks", { headers, json: webhook("invoice.update", sim.webhookUrl) })
        const listed = await sim.call("GET", "/webhooks", { headers })
        const one = await sim.call("GET", "/webhooks/1500001", { headers })
        const gone = await sim.call("DELETE", "/webhooks/1500001", { headers })
        const after = await sim.call("GET", "/webhooks/1500001", { headers })

        expect(made.json).toEqual({
            id: 1500001,
            type: "invoice.update",
            url: sim.webhookUrl,
            isActive: true,
            retailerId: 700123,
            description: "",
        })
        expect(listed.json).toMatchObject({ total: 1, data: [{ id: 1500001 }] })
        expect([one.status, gone.json, after.status]).toEqual([
            200,
            { message: kiotvietWords("message.hookDeleted") },
            404,
        ])
        await sim.close()
    })

    it("refuses a second one of a type, an unknown type, a bad address and a short secret", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        const post = (json: unknown) => sim.call("POST", "/webhooks", { headers, json })
        await register(sim, headers, "invoice.update")

        const answers = [
            await post(webhook("invoice.update", sim.webhookUrl)),
            await post(webhook("invoice.delete", sim.webhookUrl)),
            await post(webhook("order.update", "ftp://example.test/hook")),
            await post(webhook("order.update", sim.webhookUrl, "c2hvcnQ=")),
        ]

        expect(answers.map((answer) => answer.status)).toEqual([400, 400, 400, 400])
        await sim.close()
    })
})

describe("a registration and the answers to its webhooks", () => {
    it("turns a registration inactive after an answer that stops delivery, and not after another", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await register(sim, headers, "invoice.update", "order.update")
        const context = mock<Parameters<typeof kiotvietTried>[1]>()
        Object.assign(context, { state: sim.state })
        const event = { type: "invoice.update", url: sim.webhookUrl, payload: null }
        const answered = (status: number) => ({
            event,
            verdict: { ok: false as const, retry: false, failure: "status" as const },
            receipt: { status, body: "" },
            isLast: true,
        })
        const actives = async () => {
            const listed = await sim.call("GET", "/webhooks", { headers, query: { orderBy: "type" } })
            return [member(listed.json, "data", 0, "isActive"), member(listed.json, "data", 1, "isActive")]
        }

        await kiotvietTried(answered(500), context)
        const afterServerError = await actives()
        await kiotvietTried(answered(401), context)

        expect(afterServerError).toEqual([true, true])
        expect(await actives()).toEqual([false, true])
        await sim.close()
    })

    it("sends nothing for an inactive registration", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await sim.call("POST", "/webhooks", {
            headers,
            json: { Webhook: { Type: "customer.update", Url: sim.webhookUrl, IsActive: false } },
        })

        await sim.act("add-customer", { name: "New Person" })

        expect(sim.received).toEqual([])
        expect(member((await sim.call("GET", "/webhooks", { headers })).json, "data", 0, "isActive")).toBe(false)
        await sim.close()
    })
})
