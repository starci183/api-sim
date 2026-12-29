import { Test } from "@nestjs/testing"
import { createHmac } from "node:crypto"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { META_SEED_COPY } from "./messages/meta.messages"
import { isRecord } from "@modules/platform/primitives"
import type { MetaState } from "./meta.contracts"
import { META_VENDOR } from "./vendor.policy"

const PAGE = "100900000000001"

const SUBJECT: unique symbol = Symbol("meta.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const start = async (): Promise<SimulationHarness> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => META_VENDOR }, ...simulationProviders(META_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof META_VENDOR>(SUBJECT))
}

const isState = (value: unknown): boolean => isRecord(value) && Array.isArray(value.pages)

const assertState: (value: unknown) => asserts value is MetaState = (value) => {
    expect(isState(value)).toBe(true)
}

describe("META_VENDOR", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await start()
    })
    afterEach(() => sim.close())

    const state = (): MetaState => {
        const value: unknown = sim.state
        assertState(value)
        return value
    }
    const token = (): string => sim.settings.values.pageToken ?? ""
    const bearer = () => ({ authorization: `Bearer ${token()}` })
    const subscribe = (fields: string) =>
        sim.call("POST", `/v27.0/${PAGE}/subscribed_apps`, { headers: bearer(), form: { subscribed_fields: fields } })
    const chat = (profileId: string) => state().conversations.find((one) => one.profileId === profileId)
    const reply = (recipient: string, text: string) =>
        sim.call("POST", "/me/messages", {
            headers: bearer(),
            json: { recipient: { id: recipient }, message: { text } },
        })
    const signatureOf = (body: Buffer): string =>
        `sha256=${createHmac("sha256", sim.settings.values.appSecret ?? "")
            .update(body)
            .digest("hex")}`
    const verified = async () => {
        await subscribe("messages,message_echoes,message_deliveries,message_reads,feed,leadgen")
        sim.received.length = 0
    }

    it("runs a whole conversation: the customer writes, the app answers, the echo comes back, all signed", async () => {
        await verified()
        const { deliveryIds } = await sim.act("messages", { profileId: "p-an", text: META_SEED_COPY.askSize })
        expect(deliveryIds).toHaveLength(1)
        const [incoming] = sim.received
        const psid = chat("p-an")?.scopedId ?? ""
        expect(incoming?.headers["x-hub-signature-256"]).toBe(signatureOf(incoming?.rawBody ?? Buffer.alloc(0)))
        expect(incoming?.body).toContain("\\u01a1")
        expect([...(incoming?.rawBody ?? [])].every((byte) => byte < 128)).toBe(true)
        await expect(new Response(incoming?.body).json()).resolves.toMatchObject({
            object: "page",
            entry: [
                {
                    id: PAGE,
                    messaging: [
                        { sender: { id: psid }, recipient: { id: PAGE }, message: { text: META_SEED_COPY.askSize } },
                    ],
                },
            ],
        })

        const sent = await reply(psid, META_SEED_COPY.answerSize)
        expect(sent.status).toBe(200)
        expect(sent.json).toMatchObject({ recipient_id: psid })
        const [, echo, delivery] = sim.received
        expect(echo?.headers["x-hub-signature-256"]).toBe(signatureOf(echo?.rawBody ?? Buffer.alloc(0)))
        await expect(new Response(echo?.body).json()).resolves.toMatchObject({
            entry: [
                {
                    messaging: [
                        {
                            sender: { id: PAGE },
                            recipient: { id: psid },
                            message: { is_echo: true, text: META_SEED_COPY.answerSize },
                        },
                    ],
                },
            ],
        })
        expect(delivery?.body).toContain('"delivery"')

        await sim.act("read", { conversationId: chat("p-an")?.id })
        expect(sim.received[3]?.body).toContain('"watermark"')
    })
})

describe("META_VENDOR in the modes and refusals", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await start()
    })
    afterEach(() => sim.close())

    const state = (): MetaState => {
        const value: unknown = sim.state
        assertState(value)
        return value
    }
    const token = (): string => sim.settings.values.pageToken ?? ""
    const bearer = () => ({ authorization: `Bearer ${token()}` })
    const subscribe = (fields: string) =>
        sim.call("POST", `/v27.0/${PAGE}/subscribed_apps`, { headers: bearer(), form: { subscribed_fields: fields } })
    const chat = (profileId: string) => state().conversations.find((one) => one.profileId === profileId)
    const reply = (recipient: string, text: string) =>
        sim.call("POST", "/me/messages", {
            headers: bearer(),
            json: { recipient: { id: recipient }, message: { text } },
        })
    const verified = async () => {
        await subscribe("messages,message_echoes,message_deliveries,message_reads,feed,leadgen")
        sim.received.length = 0
    }

    it("sends nothing for a field the Page is not subscribed to", async () => {
        await subscribe("feed")
        sim.received.length = 0
        const { deliveryIds } = await sim.act("messages", { profileId: "p-an", text: "a" })
        expect(deliveryIds).toEqual([])
        expect(sim.received).toHaveLength(0)
    })

    it("sends the same event twice in mode duplicate", async () => {
        await verified()
        await sim.setMode("duplicate", { times: 1 })
        await sim.act("messages", { profileId: "p-an", text: "a" })
        expect(sim.received).toHaveLength(2)
        expect(sim.received[0]?.body).toBe(sim.received[1]?.body)
    })

    it("keeps the message although the app saw a 500", async () => {
        await sim.act("messages", { profileId: "p-an", text: "a" })
        const before = chat("p-an")?.messages.length ?? 0
        await sim.setMode("error", { errorKind: "after", times: 1 })
        const answer = await reply(chat("p-an")?.scopedId ?? "", "b")
        expect(answer.status).toBe(500)
        expect(answer.json).toMatchObject({ error: { code: 2 } })
        expect(chat("p-an")?.messages).toHaveLength(before + 1)
    })

    it("refuses a message outside 24 hours, to a blocked customer and with a wrong token", async () => {
        const psid = chat("p-an")?.scopedId ?? ""
        await sim.forward(25 * 3_600_000)
        expect((await reply(psid, "a")).json).toMatchObject({ error: { code: 10, error_subcode: 2534022 } })
        await sim.act("block", { conversationId: chat("p-an")?.id })
        expect((await reply(psid, "a")).json).toMatchObject({ error: { code: 551, error_subcode: 1545041 } })
        const wrong = await sim.call("GET", "/me", { query: { access_token: "nope" } })
        expect(wrong.status).toBe(400)
        expect(wrong.json).toMatchObject({ error: { code: 190 } })
        const gone = await sim.call("GET", "/999", { headers: bearer() })
        expect(gone.json).toMatchObject({ error: { code: 100, error_subcode: 33 } })
        expect((await sim.call("PUT", "/me", { headers: bearer() })).json).toMatchObject({ error: { code: 100 } })
    })
})

describe("META_VENDOR, tokens and webhooks", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await start()
    })
    afterEach(() => sim.close())

    const state = (): MetaState => {
        const value: unknown = sim.state
        assertState(value)
        return value
    }
    const token = (): string => sim.settings.values.pageToken ?? ""
    const bearer = () => ({ authorization: `Bearer ${token()}` })
    const subscribe = (fields: string) =>
        sim.call("POST", `/v27.0/${PAGE}/subscribed_apps`, { headers: bearer(), form: { subscribed_fields: fields } })
    const verified = async () => {
        await subscribe("messages,message_echoes,message_deliveries,message_reads,feed,leadgen")
        sim.received.length = 0
    }

    it("invalidates the ready token when tokens expire", async () => {
        await sim.setMode("expired")
        const answer = await sim.call("GET", "/me", { headers: bearer() })
        expect(answer.json).toMatchObject({ error: { code: 190, error_subcode: 463 } })
    })

    it("does not let a page token touch another Page", async () => {
        state().pages.push({
            id: "555",
            name: "x",
            category: "x",
            instagramId: "556",
            instagramUsername: "x",
            followers: 0,
            subscribedFields: [],
        })
        const answer = await sim.call("POST", "/555/feed", { headers: bearer(), form: { message: "a" } })
        expect(answer.status).toBe(403)
        expect(answer.json).toMatchObject({ error: { code: 200 } })
        expect((await sim.call("GET", "/555", { headers: bearer() })).status).toBe(403)
    })

    it("checks the webhook address with hub.challenge", async () => {
        sim.reply(200, "1158201444")
        const { result } = await sim.act("verify", {})
        expect(result).toEqual({ verified: true })
        expect(sim.received[0]?.method).toBe("GET")
        expect(sim.received[0]?.path).toContain("hub.mode=subscribe")
        expect(sim.received[0]?.path).toContain(`hub.verify_token=${sim.settings.values.verifyToken}`)
        sim.reply(200, "wrong")
        expect((await sim.act("verify", {})).result).toEqual({ verified: false })
    })

    it("retries a refused webhook on the simulated clock", async () => {
        await verified()
        sim.reply(500)
        await sim.act("messages", { profileId: "p-an", text: "a" })
        await sim.forward(1000)
        expect(sim.received).toHaveLength(2)
        expect((await sim.view()).deliveries[0]?.scheduleIsPublished).toBe(false)
    })

    it("answers the unknown path and the media file", async () => {
        expect((await sim.call("PATCH", "/me")).status).toBe(400)
        const picture = await sim.call("GET", "/_media/abc.png")
        expect(picture.headers["content-type"]).toBe("image/png")
    })
})

describe("META_VENDOR at what the phones show", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await start()
        await sim.call("POST", `/v27.0/${PAGE}/subscribed_apps`, {
            headers: bearer(),
            form: { subscribed_fields: "messages,feed" },
        })
        sim.received.length = 0
    })
    afterEach(() => sim.close())

    const state = (): MetaState => {
        const value: unknown = sim.state
        assertState(value)
        return value
    }
    const bearer = () => ({ authorization: `Bearer ${sim.settings.values.pageToken ?? ""}` })
    const chat = () => state().conversations.find((one) => one.profileId === "p-an")
    const send = (json: object) => sim.call("POST", "/me/messages", { headers: bearer(), json })

    it("keeps the quick replies of a Page message and sends the payload of a tap", async () => {
        const psid = chat()?.scopedId ?? ""
        const sent = await send({
            recipient: { id: psid },
            message: {
                text: "Pick a size",
                quick_replies: [
                    { content_type: "text", title: "An extremely long size name", payload: "SIZE_M" },
                    { content_type: "user_email" },
                ],
            },
        })
        expect(sent.status).toBe(200)
        expect(chat()?.messages.at(-1)?.quickReplies).toEqual([{ title: "An extremely long si", payload: "SIZE_M" }])
        sim.received.length = 0
        await sim.act("messages", { profileId: "p-an", text: "Medium", quickReply: "SIZE_M" })
        expect(sim.received[0]?.body).toContain('"quick_reply":{"payload":"SIZE_M"}')
    })

    it.each([
        [[{ content_type: "text", title: "a" }]],
        [Array.from({ length: 14 }, () => ({ title: "a", payload: "b" }))],
        ["x"],
    ])("refuses quick replies %j", async (quickReplies) => {
        const sent = await send({
            recipient: { id: chat()?.scopedId },
            message: { text: "a", quick_replies: quickReplies },
        })
        expect(sent.status).toBe(400)
    })

    it("shows typing and seen as the sender actions say, and an answer ends the typing", async () => {
        const recipient = { id: chat()?.scopedId }
        await send({ recipient, sender_action: "typing_on" })
        expect(Date.parse(chat()?.typingUntil ?? "")).toBeGreaterThan(0)
        await send({ recipient, sender_action: "mark_seen" })
        expect(chat()?.seenByPageAt).toBeTruthy()
        await send({ recipient, sender_action: "typing_off" })
        expect(chat()?.typingUntil).toBeNull()
        await send({ recipient, sender_action: "typing_on" })
        await send({ recipient, message: { text: "a" } })
        expect(chat()?.typingUntil).toBeNull()
        expect((await send({ recipient, sender_action: "dance" })).status).toBe(400)
    })
})

describe("META_VENDOR at the Page a customer sees", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await start()
        await sim.call("POST", `/v27.0/${PAGE}/subscribed_apps`, {
            headers: { authorization: `Bearer ${sim.settings.values.pageToken ?? ""}` },
            form: { subscribed_fields: "messages,feed" },
        })
        sim.received.length = 0
    })
    afterEach(() => sim.close())

    const post = () => {
        const value: unknown = sim.state
        assertState(value)
        return value.posts.find((one) => one.platform === "messenger")
    }

    it("likes a post once per person and takes the like back, telling the app each time", async () => {
        const postId = post()?.id ?? ""
        const before = post()?.likes ?? 0
        await sim.act("likes", { profileId: "p-an", postId })
        expect(post()?.likes).toBe(before + 1)
        expect(sim.received.at(-1)?.body).toContain('"item":"reaction","reaction_type":"like","verb":"add"')
        await sim.act("likes", { profileId: "p-an", postId })
        expect(post()?.likes).toBe(before)
        expect(sim.received.at(-1)?.body).toContain('"verb":"remove"')
    })

    it("publishes a post of the Page with the picture its owner chose", async () => {
        const picture = "data:text/plain;base64,aGk="
        await expect(sim.act("posts", { message: "a", image: true, picture })).rejects.toMatchObject({
            code: "META_ACTION_INPUT",
        })
        await sim.act("posts", { message: "a", image: true })
        expect(post()?.attachments[0]?.url).toContain("/_media/")
    })
})
