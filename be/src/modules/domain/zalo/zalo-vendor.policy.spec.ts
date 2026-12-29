import { createHash } from "node:crypto"
import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.vendor.policy")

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

const REDIRECT = "http://127.0.0.1:3000/zalo/callback"
const VERIFIER = "a-verifier-that-is-long-enough-for-pkce-0123456789"
const NOW_MS = Date.parse("2026-01-15T03:00:00.000Z")

const signature = (sim: SimulationHarness, body: string, timestamp: string) =>
    createHash("sha256")
        .update(`${sim.settings.values.appId ?? ""}${body}${timestamp}${sim.settings.values.oaSecretKey ?? ""}`)
        .digest("hex")

const codeFor = async (sim: SimulationHarness) => {
    const page = await sim.call("GET", "/v4/oa/permission", {
        query: {
            app_id: sim.settings.values.appId ?? "",
            redirect_uri: REDIRECT,
            state: "xyz",
            code_challenge: createHash("sha256").update(VERIFIER).digest("base64url"),
        },
    })
    const screen = new URL(page.headers.location ?? "")
    expect([page.status, screen.pathname]).toEqual([302, "/zalo/permission"])
    const { result } = await sim.act("sign-in", { requestId: screen.searchParams.get("request"), allow: true })
    const back = new URL(String(at(result, "redirectTo")))
    expect(`${back.origin}${back.pathname}`).toBe(REDIRECT)
    expect(back.searchParams.get("state")).toBe("xyz")
    expect(back.searchParams.get("oa_id")).toBe("4000000000000000001")
    return back.searchParams.get("code") ?? ""
}

const tokenCall = (sim: SimulationHarness, form: Record<string, string>) =>
    sim.call("POST", "/v4/oa/access_token", {
        headers: { secret_key: sim.settings.values.appSecret ?? "" },
        form: { app_id: sim.settings.values.appId ?? "", ...form },
    })

const exchange = (sim: SimulationHarness, code: string, verifier = VERIFIER) =>
    tokenCall(sim, { grant_type: "authorization_code", code, code_verifier: verifier })

const refresh = (sim: SimulationHarness, token: unknown) => {
    const given = encodeURIComponent(String(at(token, "refresh_token")))
    const client = `app_id=${sim.settings.values.appId ?? ""}`
    return sim.call("POST", "/v4/oa/access_token", {
        headers: {
            secret_key: sim.settings.values.appSecret ?? "",
            "content-type": "application/x-www-form-urlencoded",
        },
        body: `grant_type=refresh_token&refresh_token=${given}&${client}`,
    })
}

/** A connected app: its tokens and the header every call carries. */
const connected = async (sim: SimulationHarness) => {
    const answer = await exchange(sim, await codeFor(sim))
    return { token: answer.json, auth: { access_token: String(at(answer.json, "access_token")) } }
}

/** The id of the seeded customer. */
const customer = async (sim: SimulationHarness, auth: Record<string, string>) => {
    const listed = await sim.call("GET", "/v3.0/oa/user/getlist", { headers: auth })
    return String(at(listed.json, "data", "users", 0, "user_id"))
}

const say = (sim: SimulationHarness, auth: Record<string, string>, userId: string, message: object) =>
    sim.call("POST", "/v3.0/oa/message/cs", { headers: auth, json: { recipient: { user_id: userId }, message } })

const template = (sim: SimulationHarness, auth: Record<string, string>, change: object = {}) =>
    sim.call("POST", "/message/template", {
        headers: auth,
        json: {
            phone: "84900000001",
            template_id: "500001",
            template_data: { customer_name: "An", date: "20/01/2026", code: "A1" },
            tracking_id: "order-1",
            ...change,
        },
    })

const upload = (sim: SimulationHarness, auth: Record<string, string>, kind: string, type: string, text: string) =>
    sim.call("POST", `/v2.0/oa/upload/${kind}`, {
        headers: { ...auth, "content-type": "multipart/form-data; boundary=edge" },
        body: [
            "--edge",
            `Content-Disposition: form-data; name="file"; filename="a.bin"`,
            `Content-Type: ${type}`,
            "",
            text,
            "--edge--",
            "",
        ].join("\r\n"),
    })

afterEach(stopSimulations)

describe("Zalo as an app uses it", () => {
    it("connects with PKCE, answers a customer, and receives webhooks it can verify", async () => {
        const sim = await build()
        const code = await codeFor(sim)

        const wrong = await exchange(sim, code, "another-verifier")
        const token = await exchange(sim, code)
        const spent = await exchange(sim, code)
        const auth = { access_token: String(at(token.json, "access_token")) }
        const userId = await customer(sim, auth)
        const written = await sim.act("messages", { profileId: "p-an", text: "hi" })
        const said = await say(sim, auth, userId, { text: "hello" })

        expect(wrong.json).toMatchObject({ error: -14008 })
        expect(token.json).toMatchObject({ expires_in: "90000" })
        expect(spent.json).toMatchObject({ error: -14019 })
        expect(said.json).toMatchObject({ error: 0, message: "Success", data: { user_id: userId } })
        expect(written.deliveryIds).toHaveLength(1)
        const [hook, echo] = sim.received
        const body = hook?.body ?? ""
        expect(hook?.headers["x-zevent-signature"]).toBe(`mac=${signature(sim, body, String(NOW_MS))}`)
        await expect(new Response(body).json()).resolves.toMatchObject({
            event_name: "user_send_text",
            app_id: sim.settings.values.appId,
            sender: { id: userId },
            message: { text: "hi" },
            timestamp: String(NOW_MS),
        })
        await expect(new Response(echo?.body).json()).resolves.toMatchObject({ event_name: "oa_send_text" })
        await sim.close()
    })

    it("lets only one of two parallel refreshes win, and ends the old pair", async () => {
        const sim = await build()
        const { token, auth } = await connected(sim)

        const both = await Promise.all([refresh(sim, token), refresh(sim, token)])
        const old = await sim.call("GET", "/v2.0/oa/getoa", { headers: auth })

        expect(both.map((answer) => at(answer.json, "error") ?? 0).toSorted()).toEqual([-14014, 0])
        expect(old.json).toMatchObject({ error: -216 })
        await sim.close()
    })
})

describe("Zalo account and consultation messages", () => {
    it("sends an uploaded picture, a file and a sticker, and serves them", async () => {
        const sim = await build()
        const { auth } = await connected(sim)
        const userId = await customer(sim, auth)
        const media = (element: object) => ({
            attachment: { type: "template", payload: { template_type: "media", elements: [element] } },
        })

        const image = await upload(sim, auth, "image", "image/png", "png-bytes")
        const file = await upload(sim, auth, "file", "application/pdf", "pdf-bytes")
        const picture = await say(
            sim,
            auth,
            userId,
            media({
                media_type: "image",
                attachment_id: at(image.json, "data", "attachment_id"),
            }),
        )
        const sticker = await say(sim, auth, userId, media({ media_type: "sticker", attachment_id: "sticker-ok" }))
        const document = await say(sim, auth, userId, {
            attachment: { type: "file", payload: { token: at(file.json, "data", "token") } },
        })
        const served = await sim.call("GET", `/files/${String(at(image.json, "data", "attachment_id"))}`)

        expect([picture, sticker, document].map((answer) => at(answer.json, "error"))).toEqual([0, 0, 0])
        expect(served.text).toBe("png-bytes")
        expect(sim.received).toHaveLength(3)
        await sim.close()
    })
})

describe("Zalo template messages", () => {
    it("sends to a phone, reports delivery and counts the quota", async () => {
        const sim = await build()
        const { auth } = await connected(sim)

        const sent = await template(sim, auth)
        const id = String(at(sent.json, "data", "msg_id"))
        const before = await sim.call("GET", "/message/status", { headers: auth, query: { message_id: id } })
        await sim.act("template-delivered", { messageId: id })
        const after = await sim.call("GET", "/message/status", { headers: auth, query: { message_id: id } })
        const quota = await sim.call("GET", "/message/quota", { headers: auth })

        expect(sent.json).toMatchObject({ error: 0, data: { quota: { dailyQuota: "500", remainingQuota: "499" } } })
        expect([at(before.json, "data", "status"), at(after.json, "data", "status")]).toEqual([0, 1])
        expect(quota.json).toMatchObject({ data: { remainingQuota: "499" } })
        await expect(new Response(sim.received[0]?.body).json()).resolves.toMatchObject({
            event_name: "user_received_message",
            message: { msg_id: id, tracking_id: "order-1" },
        })
        await sim.close()
    })
})

describe("Zalo webhooks from the person", () => {
    it("carries the customer's own photo to the app, which downloads it from the address in the webhook", async () => {
        const sim = await build()
        const photo = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from("the photo of An")])
        const picture = `data:image/jpeg;base64,${photo.toString("base64")}`

        await sim.act("messages", { profileId: "p-an", kind: "image", text: "mau nay con khong", picture })
        const event: unknown = await new Response(sim.received.at(-1)?.body).json()
        const url = String(at(event, "message", "attachments", 0, "payload", "url"))
        const answer = await sim.call("GET", url.replace(sim.origin, ""))

        expect(at(event, "event_name")).toBe("user_send_image")
        expect([url.startsWith(sim.origin), answer.headers["content-type"]]).toEqual([true, "image/jpeg"])
        expect(answer.text).toBe(photo.toString())
        await sim.close()
    })

    it("sends every kind of customer message, seen, follow and unfollow", async () => {
        const sim = await build()
        const { auth } = await connected(sim)
        await say(sim, auth, await customer(sim, auth), { text: "hello" })

        for (const kind of ["image", "sticker", "file", "location"])
            await sim.act("messages", { profileId: "p-an", kind })
        await sim.act("follow", { profileId: "p-binh" })
        await sim.act("follow", { profileId: "p-binh", following: false })

        const names = await Promise.all(
            sim.received.map(async (hook) => at(await new Response(hook.body).json(), "event_name")),
        )
        expect(names).toEqual([
            "oa_send_text",
            "user_seen_message",
            "user_send_image",
            "user_send_sticker",
            "user_send_file",
            "user_send_location",
            "follow",
            "unfollow",
        ])
        await sim.close()
    })
})

describe("Zalo in the five modes", () => {
    it("sends a webhook twice in duplicate mode", async () => {
        const sim = await build()
        await sim.setMode("duplicate", { times: 1 })

        await sim.act("messages", { profileId: "p-an", text: "x" })

        expect(sim.received).toHaveLength(2)
        expect(sim.received[1]?.body).toBe(sim.received[0]?.body)
        await sim.close()
    })

    it("keeps the message when it answers 500 after the work", async () => {
        const sim = await build()
        const { auth } = await connected(sim)
        const userId = await customer(sim, auth)
        await sim.setMode("error", { errorKind: "after", times: 1 })

        const failed = await say(sim, auth, userId, { text: "once" })

        expect(failed.status).toBe(500)
        expect(sim.received).toHaveLength(1)
        await sim.close()
    })

    it("breaks the access token in mode expired, and a refresh repairs it", async () => {
        const sim = await build()
        const { token, auth } = await connected(sim)
        await sim.setMode("expired")

        const refused = await sim.call("GET", "/v2.0/oa/getoa", { headers: auth })
        const next = await refresh(sim, token)
        const served = await sim.call("GET", "/v2.0/oa/getoa", {
            headers: { access_token: String(at(next.json, "access_token")) },
        })

        expect(refused.json).toMatchObject({ error: -220 })
        expect(served.json).toMatchObject({ error: 0 })
        await sim.close()
    })
})
