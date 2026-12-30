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

const SUBJECT: unique symbol = Symbol("zalo.answering.policy")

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

const CUSTOMER = { id: zaloUserId("oa", "p-an", "tiem-mau") }
const ACCOUNT = { id: "4000000000000000001" }

/** Sends a consultation message as the app under test. */
const say = (sim: SimulationHarness, message: object) => {
    Object.assign(Object(sim.state), {
        tokens: {
            accessToken: "access-a",
            accessExpiresAt: "2026-03-01T00:00:00.000Z",
            accessValid: true,
            renewalToken: "renewal-a",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
        },
    })
    return sim.call("POST", "/v3.0/oa/message/cs", {
        headers: { access_token: "access-a" },
        json: { recipient: { user_id: CUSTOMER.id }, message },
    })
}

/** The bodies of the webhooks the app got, the oldest first. */
const bodies = (sim: SimulationHarness): Promise<ReadonlyArray<unknown>> =>
    Promise.all(sim.received.map((hook) => new Response(hook.body).json()))

const last = (sim: SimulationHarness, ...names: ReadonlyArray<string | number>): unknown =>
    at(sim.state, "conversations", 0, "messages", ...names)

const BUTTONS = [
    { title: "Con hang", type: "oa.query.show", payload: "#con-hang" },
    { title: "Bo qua", type: "oa.query.hide", payload: "#bo-qua" },
    { title: "Xem trang", type: "oa.open.url", payload: { url: "https://app.example.test/a" } },
]

const withButtons = { text: "Chon giup shop", attachment: { type: "template", payload: { buttons: BUTTONS } } }

const card = {
    attachment: {
        type: "template",
        payload: {
            template_type: "request_user_info",
            elements: [{ title: "Tiem", subtitle: "Cho xin thong tin", image_url: "https://app.example.test/a.png" }],
        },
    },
}

afterEach(stopSimulations)

describe("seeing a message", () => {
    it("reports what the app sent once, and nothing for a chat without it", async () => {
        const sim = await build()
        const before = await sim.act("read", { profileId: "p-an" })
        await say(sim, { text: "one" })
        await say(sim, { text: "two" })

        const first = await sim.act("read", { profileId: "p-an" })
        const again = await sim.act("read", { profileId: "p-an" })
        const stranger = await sim.act("read", { profileId: "p-binh" })

        expect([before, first, again, stranger].map((done) => done.deliveryIds.length)).toEqual([0, 1, 0, 0])
        expect((await bodies(sim)).at(-1)).toMatchObject({
            event_name: "user_seen_message",
            sender: ACCOUNT,
            recipient: CUSTOMER,
            message: { msg_ids: [last(sim, 1, "id"), last(sim, 2, "id")] },
        })
        expect(at(sim.state, "conversations")).toHaveLength(1)
        await sim.close()
    })

    it("leaves the consultation window as it was", async () => {
        const sim = await build()
        await say(sim, { text: "one" })
        const wrote = at(sim.state, "conversations", 0, "lastCustomerAt")

        await sim.forward(60_000)
        await sim.act("read", { profileId: "p-an" })

        expect(at(sim.state, "conversations", 0, "lastCustomerAt")).toBe(wrote)
        await sim.close()
    })
})

describe("pressing a button", () => {
    it("sends the data as a message, which a hidden query keeps out of the chat", async () => {
        const sim = await build()
        await say(sim, withButtons)
        const press = (index: number) =>
            sim.act("press", { profileId: "p-an", buttonId: last(sim, 1, "buttons", index, "id") })

        await press(0)
        await press(1)

        expect((await bodies(sim)).map((body) => at(body, "event_name"))).toEqual([
            "oa_send_text",
            "user_seen_message",
            "user_send_text",
            "user_send_text",
        ])
        expect((await bodies(sim)).slice(2).map((body) => at(body, "message", "text"))).toEqual([
            "#con-hang",
            "#bo-qua",
        ])
        expect([last(sim, 2, "hidden"), last(sim, 3, "hidden")]).toEqual([undefined, true])
        await sim.close()
    })

    it("refuses a button that opens something, one of another customer and one that is not there", async () => {
        const sim = await build()
        await say(sim, withButtons)
        const shown = last(sim, 1, "buttons", 0, "id")

        for (const body of [
            { profileId: "p-an", buttonId: last(sim, 1, "buttons", 2, "id") },
            { profileId: "p-binh", buttonId: shown },
            { profileId: "p-an", buttonId: "none" },
        ])
            await expect(sim.act("press", body)).rejects.toHaveProperty(
                "code",
                expect.stringMatching(/^ZALO_BUTTON_(SILENT|MISSING)$/),
            )
        expect(sim.received).toHaveLength(1)
        await sim.close()
    })
})

describe("sharing one's information", () => {
    const GIVEN = {
        name: "An",
        phone: "84900000001",
        address: "12 Duong So 3",
        ward: "Phuong Tan Thuan",
        city: "Ho Chi Minh",
        birthday: "30/10/1999",
        gender: "male",
    }

    it("reports the answer in Zalo's words, keeps it for the customer detail and takes no second one", async () => {
        const sim = await build()
        await say(sim, card)
        const messageId = last(sim, 1, "id")

        await sim.act("share-info", { profileId: "p-an", messageId, ...GIVEN })
        const detail = await sim.call("GET", "/v3.0/oa/user/detail", {
            headers: { access_token: "access-a" },
            query: { data: JSON.stringify({ user_id: CUSTOMER.id }) },
        })

        expect((await bodies(sim)).at(-1)).toMatchObject({
            event_name: "user_submit_info",
            sender: CUSTOMER,
            recipient: ACCOUNT,
            info: {
                name: "An",
                phone: "84900000001",
                user_dob: "30/10/1999",
                gender: "Nam",
                full_address: {
                    user_city: "Ho Chi Minh",
                    user_ward: "Phuong Tan Thuan",
                    user_address: "12 Duong So 3",
                },
            },
        })
        expect(at(detail.json, "data", "shared_info")).toEqual({
            address: "12 Duong So 3",
            city: "Ho Chi Minh",
            phone: "84900000001",
            name: "An",
            user_dob: "30/10/1999",
        })
        await expect(sim.act("share-info", { profileId: "p-an", messageId, ...GIVEN })).rejects.toMatchObject({
            params: { message: "This card has its answer already." },
        })
        await sim.close()
    })

    it("leaves out what was not given, and refuses a card that is not there", async () => {
        const sim = await build()
        await say(sim, card)
        const { birthday: _, gender: __, ...needed } = GIVEN

        await expect(sim.act("share-info", { profileId: "p-an", messageId: "x", ...needed })).rejects.toMatchObject({
            code: "ZALO_CARD_MISSING",
        })
        await sim.act("share-info", { profileId: "p-an", messageId: last(sim, 1, "id"), ...needed })

        const info = at((await bodies(sim)).at(-1), "info")
        expect(info).not.toHaveProperty("user_dob")
        expect(info).not.toHaveProperty("gender")
        await sim.close()
    })
})
