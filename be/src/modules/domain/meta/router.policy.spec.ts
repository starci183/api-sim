import { SEED_NAMES } from "@modules/platform/simulation-vendor"
import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { isRecord } from "@modules/platform/primitives"
import type { MetaState } from "./meta.contracts"
import { META_VENDOR } from "./vendor.policy"

const PAGE = "100900000000001"
const IG = "17840000000000001"
const DAY = 86_400_000

const idOf = (json: unknown, key = "id"): string => {
    const value = isRecord(json) ? json[key] : undefined
    return typeof value === "string" ? value : ""
}

const SUBJECT: unique symbol = Symbol("meta.router.policy")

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

describe("the Graph paths", () => {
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
    const get = (path: string, query: Record<string, string> = {}) =>
        sim.call("GET", path, { query: { access_token: sim.settings.values.pageToken ?? "", ...query } })
    const post = (path: string, form: Record<string, string> = {}) =>
        sim.call("POST", path, { form: { access_token: sim.settings.values.pageToken ?? "", ...form } })
    const remove = (path: string) =>
        sim.call("DELETE", path, { query: { access_token: sim.settings.values.pageToken ?? "" } })

    it("reads the Page, the Instagram account, conversations and people", async () => {
        expect((await get("/v1.0/me", { fields: "id,instagram_business_account{username}" })).json).toEqual({
            id: PAGE,
            instagram_business_account: { id: "17840000000000001", username: "tiem.mau" },
        })
        const list = await get(`/${PAGE}/conversations`, {
            fields: "id,participants,messages.limit(1){message,from}",
        })
        expect(list.json).toMatchObject({ data: [{ messages: { data: [{ from: {} }] } }, {}] })
        const instagram = await get(`/${PAGE}/conversations`, { platform: "instagram" })
        expect(instagram.json).toMatchObject({ data: [{}] })
        const person = state().conversations[0]?.scopedId ?? ""
        expect((await get(`/${PAGE}/conversations`, { user_id: person })).json).toMatchObject({ data: [{}] })
        expect((await get(`/${person}`, { fields: "name,profile_pic" })).json).toMatchObject({
            id: person,
            name: SEED_NAMES["p-an"],
        })
        expect((await get(`/${state().conversations[0]?.id}`)).status).toBe(200)
        expect((await get(`/${IG}`, { fields: "username,media.limit(1){caption}" })).json).toMatchObject({
            media: { data: [{}] },
        })
        expect((await get(`/${IG}/media`)).status).toBe(200)
    })

    it("posts to the feed, schedules, and builds a post with several photos", async () => {
        const made = await post(`/${PAGE}/feed`, { message: "hello" })
        expect(idOf(made.json)).toMatch(new RegExp(`^${PAGE}_`))
        const at = String(Math.floor(Date.parse("2026-01-15T04:00:00.000Z") / 1000))
        const later = idOf(
            (await post(`/${PAGE}/feed`, { message: "later", published: "false", scheduled_publish_time: at })).json,
        )
        const feed = async () => (await get(`/${PAGE}/published_posts`, { fields: "id", limit: "50" })).text
        expect(await feed()).not.toContain(later)
        expect((await get(`/${PAGE}/scheduled_posts`)).text).toContain(later)
        await sim.forward(3_600_000)
        expect(await feed()).toContain(later)

        const first = idOf(
            (await post(`/${PAGE}/photos`, { url: "http://example.test/a.png", published: "false" })).json,
        )
        const second = idOf(
            (await post(`/${PAGE}/photos`, { url: "http://example.test/b.png", published: "false" })).json,
        )
        const album = await post(`/${PAGE}/feed`, {
            "attached_media[0]": `{"media_fbid":"${first}"}`,
            "attached_media[1]": `{"media_fbid":"${second}"}`,
        })
        expect(state().posts.find((one) => one.id === idOf(album.json))?.attachments).toHaveLength(2)
        expect((await post(`/${PAGE}/photos`, { url: "http://example.test/c.png" })).text).toContain("post_id")
        expect((await post(`/${PAGE}/videos`, { file_url: "http://example.test/v.mp4" })).status).toBe(200)
        expect((await get(`/${PAGE}/feed`)).status).toBe(200)
        expect((await post(`/${idOf(made.json)}`, { message: "new" })).json).toEqual({ success: true })
        expect((await get(`/${idOf(made.json)}`)).json).toMatchObject({ message: "new" })
        expect((await remove(`/${idOf(made.json)}`)).json).toEqual({ success: true })
        expect(
            (await post(`/${PAGE}/feed`, { message: "x", published: "false", scheduled_publish_time: "1" })).status,
        ).toBe(400)
    })
})

describe("the Graph paths of posts, comments and objects", () => {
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
    const get = (path: string, query: Record<string, string> = {}) =>
        sim.call("GET", path, { query: { access_token: sim.settings.values.pageToken ?? "", ...query } })
    const post = (path: string, form: Record<string, string> = {}) =>
        sim.call("POST", path, { form: { access_token: sim.settings.values.pageToken ?? "", ...form } })
    const remove = (path: string) =>
        sim.call("DELETE", path, { query: { access_token: sim.settings.values.pageToken ?? "" } })

    it("comments, hides, edits and deletes", async () => {
        const target = state().posts[0]?.id ?? ""
        const comment = state().posts[0]?.comments[0]?.id ?? ""
        const mine = idOf((await post(`/${target}/comments`, { message: "thanks" })).json)
        const answer = idOf((await post(`/${comment}/comments`, { message: "yes" })).json)
        expect((await get(`/${comment}/comments`)).text).toContain(answer)
        expect((await post(`/${comment}`, { is_hidden: "true" })).json).toEqual({ success: true })
        expect((await get(`/${comment}`, { fields: "is_hidden" })).json).toEqual({ is_hidden: true, id: comment })
        expect((await post(`/${mine}`, { message: "edited" })).status).toBe(200)
        expect((await post(`/${comment}`, { message: "not mine" })).status).toBe(403)
        expect((await remove(`/${mine}`)).json).toEqual({ success: true })
        const stream = await get(`/${target}`, { fields: "comments.filter(stream).summary(true){message}" })
        expect(stream.json).toMatchObject({ comments: { summary: { total_count: 3 } } })
    })

    it("answers a comment privately, once", async () => {
        const comment = state().posts[0]?.comments[1]?.id ?? ""
        const body = { recipient: JSON.stringify({ comment_id: comment }), message: '{"text":"inbox"}' }
        expect((await post("/me/messages", body)).status).toBe(200)
        expect((await post("/me/messages", body)).json).toMatchObject({ error: { code: 10900 } })
        await sim.forward(8 * DAY)
        const old = { ...body, recipient: JSON.stringify({ comment_id: state().posts[0]?.comments[0]?.id }) }
        expect((await post("/me/messages", old)).json).toMatchObject({ error: { code: 10 } })
    })
})

describe("Instagram, lead forms and subscriptions", () => {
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
    const get = (path: string, query: Record<string, string> = {}) =>
        sim.call("GET", path, { query: { access_token: sim.settings.values.pageToken ?? "", ...query } })
    const post = (path: string, form: Record<string, string> = {}) =>
        sim.call("POST", path, { form: { access_token: sim.settings.values.pageToken ?? "", ...form } })
    const remove = (path: string) =>
        sim.call("DELETE", path, { query: { access_token: sim.settings.values.pageToken ?? "" } })

    it("publishes to Instagram in two steps and reads lead forms", async () => {
        const video = idOf((await post(`/${IG}/media`, { video_url: "http://example.test/v.mp4" })).json)
        expect((await post(`/${IG}/media_publish`, { creation_id: video })).json).toMatchObject({
            error: { code: 9007 },
        })
        await sim.forward(31_000)
        expect((await get(`/${video}`, { fields: "status_code" })).json).toMatchObject({ status_code: "FINISHED" })
        const media = idOf((await post(`/${IG}/media_publish`, { creation_id: video })).json)
        expect((await get(`/${media}`, { fields: "caption,media_type" })).json).toMatchObject({ media_type: "VIDEO" })
        const igComment = state().posts.find((one) => one.platform === "instagram" && one.comments.length > 0)
        const id = igComment?.comments[0]?.id ?? ""
        expect((await post(`/${id}/replies`, { message: "hi" })).status).toBe(200)
        expect((await get(`/${id}/replies`)).text).toContain("hi")
        expect((await post(`/${id}`, { hide: "true" })).status).toBe(200)

        await sim.act("leads", { profileId: "p-an" })
        const form = "200900000000001"
        expect((await get(`/${PAGE}/leadgen_forms`)).text).toContain(form)
        expect((await get(`/${form}`)).status).toBe(200)
        expect((await get(`/${form}/leads`)).text).toContain("an@example.test")
        expect((await get(`/${state().leads[0]?.id}`)).text).toContain("field_data")
    })

    it("manages the subscription and refuses unknown paths", async () => {
        expect((await post(`/${PAGE}/subscribed_apps`, { subscribed_fields: "feed" })).json).toEqual({ success: true })
        expect((await get(`/${PAGE}/subscribed_apps`)).json).toMatchObject({
            data: [{ subscribed_fields: ["feed"] }],
        })
        expect((await remove(`/${PAGE}/subscribed_apps`)).json).toEqual({ success: true })
        expect((await get(`/${PAGE}/subscribed_apps`)).json).toEqual({ data: [] })
        expect((await post(`/${PAGE}/subscribed_apps`, { subscribed_fields: "nope" })).status).toBe(400)
        expect((await get(`/${PAGE}/nothing`)).status).toBe(400)
        expect((await get("/a/b/c")).status).toBe(400)
        expect((await get(`/${PAGE}`, { fields: "secret" })).json).toMatchObject({ error: { code: 100 } })
    })

    it("accepts multipart bodies", async () => {
        const boundary = "xx"
        const part = (name: string, value: string) =>
            `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`
        const answer = await sim.call("POST", `/${PAGE}/feed`, {
            headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
            body: `${part("access_token", sim.settings.values.pageToken ?? "")}${part("message", "multi")}--${boundary}--\r\n`,
        })
        expect(answer.status).toBe(200)
        expect(state().posts[0]?.message).toBe("multi")
    })
})

describe("a batch over HTTP", () => {
    it("answers each operation, feeds one result to the next and answers an Instagram customer", async () => {
        const sim = await start()
        const batch = JSON.stringify([
            { method: "POST", relative_url: `${PAGE}/feed`, body: "message=batched", name: "made" },
            { method: "GET", relative_url: "v27.0/{result=made:$.id}?fields=message" },
            { method: "GET", relative_url: "999" },
        ])
        const answer = await sim.call("POST", "/v27.0/", {
            form: { access_token: sim.settings.values.pageToken ?? "", batch },
        })
        expect(answer.json).toMatchObject([null, { code: 200 }, { code: 400 }])
        expect(answer.text).toContain("batched")
        await sim.close()
    })
})
