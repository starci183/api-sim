import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { zaloUserId } from "./zalo-secret.policy"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.interactive.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ZALO_VENDOR }, ...simulationProviders(ZALO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof ZALO_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** Sends a consultation message as the app under test and answers its error number. */
const errorOf = async (sim: SimulationHarness, message: object): Promise<unknown> => {
    Object.assign(Object(sim.state), {
        tokens: {
            accessToken: "access-a",
            accessExpiresAt: "2026-03-01T00:00:00.000Z",
            accessValid: true,
            renewalToken: "renewal-a",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
        },
    })
    const answer = await sim.call("POST", "/v3.0/oa/message/cs", {
        headers: { access_token: "access-a" },
        json: { recipient: { user_id: zaloUserId("oa", "p-an", "tiem-mau") }, message },
    })
    return at(answer.json, "error")
}

const buttons = (list: ReadonlyArray<object>, text: string | null = "Chon di") => ({
    ...(text === null ? {} : { text }),
    attachment: { type: "template", payload: { buttons: list } },
})

const query = (over: object = {}) => ({ title: "Co", type: "oa.query.show", payload: "#co", ...over })

const card = (over: object = {}) => ({
    attachment: {
        type: "template",
        payload: {
            template_type: "request_user_info",
            elements: [{ title: "a", subtitle: "b", image_url: "https://app.example.test/a.png", ...over }],
        },
    },
})

afterEach(stopSimulations)

describe("a text with buttons", () => {
    it("keeps each kind of button with what it carries", async () => {
        const sim = await build()

        const error = await errorOf(
            sim,
            buttons([
                query(),
                query({ type: "oa.query.hide" }),
                { title: "Mo", type: "oa.open.url", payload: { url: "https://app.example.test/a" } },
                { title: "Goi", type: "oa.open.phone", payload: { phone_code: "84900000001" } },
                { title: "Nhan", type: "oa.open.sms", payload: { phone_code: "84900000001", content: "alo" } },
            ]),
        )

        expect(error).toBe(0)
        expect(at(sim.state, "conversations", 0, "messages", 1)).toMatchObject({
            kind: "text",
            text: "Chon di",
            buttons: [
                { title: "Co", type: "oa.query.show", data: "#co", note: null },
                { type: "oa.query.hide", data: "#co" },
                { type: "oa.open.url", data: "https://app.example.test/a" },
                { type: "oa.open.phone", data: "84900000001" },
                { type: "oa.open.sms", data: "84900000001", note: "alo" },
            ],
        })
        await sim.close()
    })

    it.each<[string, object, number]>([
        ["no text", buttons([query()], null), -201],
        ["no button", buttons([]), -201],
        ["six buttons", buttons(Array.from({ length: 6 }, () => query())), -210],
        ["a title over 100", buttons([query({ title: "x".repeat(101) })]), -210],
        ["an empty title", buttons([query({ title: "" })]), -201],
        ["data over 1000", buttons([query({ payload: "x".repeat(1001) })]), -210],
        ["a query without data", buttons([query({ payload: "" })]), -201],
        ["an object for a query", buttons([query({ payload: { url: "https://app.example.test" } })]), -201],
        ["a text for an address", buttons([query({ type: "oa.open.url" })]), -201],
        ["a script address", buttons([query({ type: "oa.open.url", payload: { url: "javascript:1" } })]), -201],
        ["a call without a number", buttons([query({ type: "oa.open.phone", payload: {} })]), -201],
        ["an SMS without a number", buttons([query({ type: "oa.open.sms", payload: { content: "a" } })]), -201],
        [
            "an SMS over 160",
            buttons([query({ type: "oa.open.sms", payload: { phone_code: "84", content: "x".repeat(161) } })]),
            -210,
        ],
        ["an unknown type", buttons([query({ type: "oa.open.door", payload: {} })]), -201],
    ])("refuses %s", async (_name, message, error) => {
        const sim = await build()

        expect(await errorOf(sim, message)).toBe(error)
        expect(sim.received).toHaveLength(0)
        await sim.close()
    })
})

describe("the card that asks for the customer's information", () => {
    it("is told to the app as an interactive message", async () => {
        const sim = await build()

        expect(await errorOf(sim, card())).toBe(0)

        const event: unknown = await new Response(sim.received[0]?.body).json()
        expect(event).toMatchObject({
            event_name: "oa_send_list",
            message: {
                text: "a",
                attachments: [
                    { type: "link", payload: { thumbnail: "https://app.example.test/a.png", description: "b" } },
                ],
            },
        })
        expect(at(sim.state, "conversations", 0, "messages", 1)).toMatchObject({ kind: "request", answeredAt: null })
        await sim.close()
    })

    it.each<[string, object, number]>([
        ["a missing title", card({ title: "" }), -201],
        ["a missing subtitle", card({ subtitle: undefined }), -201],
        ["a picture that is no address", card({ image_url: "a.png" }), -201],
        ["a title over 100", card({ title: "x".repeat(101) }), -210],
        ["a subtitle over 500", card({ subtitle: "x".repeat(501) }), -210],
    ])("refuses %s", async (_name, message, error) => {
        const sim = await build()

        expect(await errorOf(sim, message)).toBe(error)
        await sim.close()
    })
})
