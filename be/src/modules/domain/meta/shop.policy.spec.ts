import { createHmac } from "node:crypto"
import { Test } from "@nestjs/testing"
import { ControlSetupService, ControlWorldService } from "@modules/platform/simulation"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { twoShops } from "@tests/fixtures/builders/world.builder"
import { META_VENDOR } from "./vendor.policy"
import { OPERATOR } from "@tests/fixtures/builders/simulation.builder"

const SUBJECT: unique symbol = Symbol("meta.shop.policy")

const REDIRECT = "http://127.0.0.1:3000/meta/callback"

/** The vendor on the harness, with the services that change the world. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => META_VENDOR }, ...simulationProviders(META_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof META_VENDOR>(SUBJECT))
    return { sim, world: moduleRef.get(ControlWorldService), setup: moduleRef.get(ControlSetupService) }
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const text = (value: unknown, ...names: ReadonlyArray<string | number>): string => String(at(value, ...names))

const bearer = (sim: SimulationHarness) => ({ authorization: `Bearer ${sim.settings.values.pageToken ?? ""}` })

const read = (sim: SimulationHarness, path: string, query: Record<string, string> = {}) =>
    sim.call("GET", path, { headers: bearer(sim), query })

const pageId = (sim: SimulationHarness): string => text(sim.state, "pages", 0, "id")

const subscribe = (sim: SimulationHarness) =>
    sim.call("POST", "/me/subscribed_apps", {
        headers: bearer(sim),
        form: { subscribed_fields: "messages,feed,comments" },
    })

const openDialog = (sim: SimulationHarness) =>
    sim.call("GET", "/v27.0/dialog/oauth", {
        query: { client_id: sim.settings.values.appId ?? "", redirect_uri: REDIRECT },
    })

const trade = (sim: SimulationHarness, code: string) =>
    sim.call("GET", "/v27.0/oauth/access_token", {
        query: {
            client_id: sim.settings.values.appId ?? "",
            client_secret: sim.settings.values.appSecret ?? "",
            redirect_uri: REDIRECT,
            code,
        },
    })

const codeOf = async (sim: SimulationHarness): Promise<string> => {
    const screen = new URL((await openDialog(sim)).headers.location ?? "")
    const requestId = screen.searchParams.get("request")
    const { result } = await sim.act("sign-in", { requestId, allow: true, profileId: "p-an" })
    return new URL(text(result, "redirectTo")).searchParams.get("code") ?? ""
}

afterEach(stopSimulations)

describe("two shops at Meta", () => {
    it("answers each token with its own Page, whichever calls first", async () => {
        const { sim } = await build()
        const other = await sim.openShop({
            name: "Second",
            places: { meta: { followers: 5, fields: { handle: "second.shop" } } },
        })

        const [two, one] = await Promise.all([
            read(other, "/me", { fields: "id,name,followers_count,instagram_business_account" }),
            read(sim, "/me", { fields: "id,name" }),
        ])

        expect(one.json).toMatchObject({ id: "100900000000001" })
        expect(two.json).toMatchObject({
            id: pageId(other),
            name: "Second",
            followers_count: 5,
            instagram_business_account: { username: "second.shop" },
        })
        expect(sim.settings.values.appId).toBe("900000000000001")
        expect(other.settings.values.appId).toMatch(/^9\d{14}$/)
        await sim.close()
    })

    it("knows nothing of the other shop's Page, posts, conversations and people", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        const ids = [
            pageId(sim),
            text(sim.state, "pages", 0, "instagramId"),
            text(sim.state, "posts", 0, "id"),
            text(sim.state, "posts", 0, "comments", 0, "id"),
            text(sim.state, "conversations", 0, "id"),
            text(sim.state, "conversations", 0, "scopedId"),
        ]

        const answers = await Promise.all(ids.map((id) => read(other, `/${id}`)))
        const lists = await Promise.all(["feed", "conversations"].map((edge) => read(other, `/me/${edge}`)))

        expect(answers.map(({ json }) => [at(json, "error", "code"), at(json, "error", "error_subcode")])).toEqual(
            ids.map(() => [100, 33]),
        )
        expect(lists.map(({ json }) => at(json, "data"))).toEqual([[], []])
        await sim.close()
    })

    it("goes by the first operation of a batch that has no token of its own", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        const token = encodeURIComponent(other.settings.values.pageToken ?? "")
        const batch = [{ method: "GET", relative_url: `me?fields=name&access_token=${token}` }]

        const { json } = await sim.call("POST", "/", { json: { batch } })

        expect(text(json, 0, "body")).toContain("Second")
        await sim.close()
    })
})

describe("two apps at Meta", () => {
    it("signs in at the shop of the app id, and takes no code of another shop", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        const dialog = await openDialog(other)
        const code = await codeOf(sim)

        const foreign = await trade(other, code)
        const own = await trade(sim, code)

        expect(new URL(dialog.headers.location ?? "").searchParams.get("shop")).toBe(other.shop)
        expect(at(foreign.json, "error", "code")).toBe(100)
        expect(own.status).toBe(200)
        await sim.close()
    })

    it("proves and calls the webhook address of the shop where it happened, signed with that app's secret", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        await subscribe(sim)
        await subscribe(other)
        const handshakes = sim.received.splice(0)

        await other.act("messages", { profileId: "p-an", text: "BETA" })

        expect(handshakes.map(({ path }) => new URL(path, "http://x").pathname)).toEqual([
            "/webhook",
            `/webhook/${other.shop}`,
        ])
        expect(handshakes[1]?.path).toContain(other.settings.values.verifyToken)
        const [hook] = sim.received
        const signed = createHmac("sha256", other.settings.values.appSecret ?? "").update(hook?.rawBody ?? "")
        expect(sim.received).toHaveLength(1)
        expect(hook?.path).toBe(`/webhook/${other.shop}`)
        expect(hook?.headers["x-hub-signature-256"]).toBe(`sha256=${signed.digest("hex")}`)
        expect(hook?.body).toContain(pageId(other))
        await sim.close()
    })
})

describe("a shop at Meta and a world file", () => {
    const told = () => {
        const file = twoShops()
        const reply = { from: "shop", text: "ALPHA answer", at: "-1h" }
        const comment = { from: "p-an", text: "ALPHA comment", at: "-2h", replies: [reply] }
        const post = { on: "facebook" as const, text: "ALPHA post", picture: "blue", at: "-1d", comments: [comment] }
        const messages = [{ from: "customer" as const, text: "ALPHA hi", picture: "green", at: "-3h" }]
        const conversations = [{ on: "facebook" as const, person: "p-an", messages }]
        const shops = file.shops.map((shop, index) => (index === 0 ? { ...shop, posts: [post], conversations } : shop))
        return { ...file, shops }
    }

    it("shows logo and old posts at addresses an app can fetch, and tells them again", async () => {
        const { sim, world } = await build()

        await world.load(told())
        const page = await read(sim, "/me", { fields: "name,about,picture{url},verification_status" })
        const feed = await read(sim, "/me/feed", { fields: "message,full_picture,comments{message,comments{message}}" })
        const pictures = [text(page.json, "picture", "data", "url"), text(feed.json, "data", 0, "full_picture")]
        const files = await Promise.all(pictures.map((url) => sim.call("GET", url.replace(sim.origin, ""))))
        const again = await world.file(OPERATOR)

        expect(page.json).toMatchObject({ about: "ALPHA description", verification_status: "blue_verified" })
        expect(pictures.every((url) => url.startsWith(`${sim.origin}/_pictures/`))).toBe(true)
        expect(files.map(({ headers }) => headers["content-type"])).toEqual(["image/png", "image/png"])
        expect(at(feed.json, "data", 0, "comments", "data", 0)).toMatchObject({
            message: "ALPHA comment",
            comments: { data: [{ message: "ALPHA answer" }] },
        })
        expect(again.shops[0]?.posts).toMatchObject([
            { on: "facebook", text: "ALPHA post", comments: [{ from: "p-an", replies: [{ from: "shop" }] }] },
        ])
        expect(again.shops[0]?.conversations).toMatchObject([{ on: "facebook", messages: [{ text: "ALPHA hi" }] }])
        expect(again.shops[1]?.posts).toEqual([])
        await sim.close()
    })

    it("keeps tokens and subscriptions over a reset, and drops what happened", async () => {
        const { sim, setup } = await build()
        await subscribe(sim)
        const user = text((await trade(sim, await codeOf(sim))).json, "access_token")
        await sim.act("messages", { profileId: "p-an", text: "gone" })
        sim.received.length = 0

        await setup.reset({ vendor: "meta" })
        const me = await sim.call("GET", "/me", { headers: { authorization: `Bearer ${user}` } })
        await sim.act("messages", { profileId: "p-an", text: "again" })

        expect(me.status).toBe(200)
        expect(JSON.stringify(sim.state)).not.toContain("gone")
        expect(sim.received).toHaveLength(1)
        await sim.close()
    })
})
