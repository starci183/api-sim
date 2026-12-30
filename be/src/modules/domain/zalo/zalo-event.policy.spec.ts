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

const SUBJECT: unique symbol = Symbol("zalo.event.policy")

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

/** Gives the vendor a living access token, and answers the header that carries it. */
const signedIn = (sim: SimulationHarness) => {
    Object.assign(Object(sim.state), {
        tokens: {
            accessToken: "access-a",
            accessExpiresAt: "2026-01-16T04:00:00.000Z",
            accessValid: true,
            renewalToken: "renewal-a",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
        },
    })
    return { access_token: "access-a" }
}

const CUSTOMER = { id: zaloUserId("oa", "p-an", "tiem-mau") }
const ACCOUNT = { id: "4000000000000000001" }

/** The body of one webhook the app got. */
const bodyOf = (sim: SimulationHarness, index: number): Promise<unknown> =>
    new Response(sim.received[index]?.body).json()

/** What every event carries, at the harness's first instant. */
const envelope = (sim: SimulationHarness, name: string) => ({
    app_id: sim.settings.values.appId,
    event_name: name,
    timestamp: String(Date.parse("2026-01-15T03:00:00.000Z")),
})

const write = (sim: SimulationHarness, message: object) => sim.act("messages", { profileId: "p-an", ...message })

afterEach(stopSimulations)

describe("the event of a message", () => {
    it("names the customer as sender and the account as recipient", async () => {
        const sim = await build()

        const { result } = await write(sim, { text: "hi" })

        await expect(bodyOf(sim, 0)).resolves.toEqual({
            ...envelope(sim, "user_send_text"),
            user_id_by_app: zaloUserId("app", "p-an", "tiem-mau"),
            sender: CUSTOMER,
            recipient: ACCOUNT,
            message: { msg_id: at(result, "id"), text: "hi" },
        })
        await sim.close()
    })

    it("carries each kind of attachment in Zalo's shape", async () => {
        const sim = await build()

        const image = await write(sim, { kind: "image" })
        const sticker = await write(sim, { kind: "sticker", text: "sticker-ok" })
        const file = await write(sim, { kind: "file" })
        await write(sim, { kind: "location" })

        const attachments = await Promise.all([0, 1, 2, 3].map(async (i) => at(await bodyOf(sim, i), "message")))
        const url = at(image.result, "url")
        expect(attachments.map((message) => at(message, "attachments"))).toEqual([
            [{ type: "image", payload: { url, thumbnail: url } }],
            [{ type: "sticker", payload: { id: "sticker-ok", url: at(sticker.result, "url") } }],
            [{ type: "file", payload: { url: at(file.result, "url"), name: at(file.result, "fileName") } }],
            [{ type: "location", payload: { coordinates: { latitude: "10.762", longitude: "106.66" } } }],
        ])
        await sim.close()
    })

    it("names the account as sender of its own message", async () => {
        const sim = await build()

        await sim.call("POST", "/v3.0/oa/message/cs", {
            headers: signedIn(sim),
            json: { recipient: { user_id: CUSTOMER.id }, message: { text: "hello" } },
        })

        await expect(bodyOf(sim, 0)).resolves.toMatchObject({
            event_name: "oa_send_text",
            sender: ACCOUNT,
            recipient: CUSTOMER,
        })
        await sim.close()
    })
})

describe("the other events", () => {
    it("lists the messages the customer has read", async () => {
        const sim = await build()
        Object.assign(Object(at(sim.state, "conversations", 0, "messages", 0)), { from: "oa" })

        await write(sim, { text: "hi" })

        await expect(bodyOf(sim, 0)).resolves.toEqual({
            ...envelope(sim, "user_seen_message"),
            user_id_by_app: zaloUserId("app", "p-an", "tiem-mau"),
            sender: CUSTOMER,
            recipient: ACCOUNT,
            message: { msg_ids: ["seed-hello"] },
        })
        await sim.close()
    })

    it("says who follows and unfollows", async () => {
        const sim = await build()

        await sim.act("follow", { profileId: "p-an", following: false })
        await sim.act("follow", { profileId: "p-an" })

        await expect(bodyOf(sim, 0)).resolves.toEqual({
            ...envelope(sim, "unfollow"),
            oa_id: ACCOUNT.id,
            user_id_by_app: zaloUserId("app", "p-an", "tiem-mau"),
            follower: CUSTOMER,
            source: "oa_profile",
        })
        await expect(bodyOf(sim, 1)).resolves.toMatchObject({ event_name: "follow" })
        await sim.close()
    })

    it("reports a delivered template message with its tracking id", async () => {
        const sim = await build()
        Object.assign(Object(sim.state), {
            templateMessages: [{ id: "msg-1", profileId: "p-an", trackingId: "order-1", deliveredAt: null }],
        })

        await sim.act("template-delivered", { messageId: "msg-1" })

        await expect(bodyOf(sim, 0)).resolves.toEqual({
            ...envelope(sim, "user_received_message"),
            sender: ACCOUNT,
            recipient: { id: zaloUserId("app", "p-an", "tiem-mau") },
            message: {
                delivery_time: String(Date.parse("2026-01-15T03:00:00.000Z")),
                msg_id: "msg-1",
                tracking_id: "order-1",
            },
        })
        await sim.close()
    })

    it("stamps the real time after the simulated clock was moved forward", async () => {
        const sim = await build()
        await sim.forward(86_400_000)

        await write(sim, { text: "hi" })

        await expect(bodyOf(sim, 0)).resolves.toMatchObject({ timestamp: String(sim.clock.now().getTime()) })
        await sim.close()
    })
})
