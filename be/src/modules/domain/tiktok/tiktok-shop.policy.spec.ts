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
import { TIKTOK_VENDOR } from "./tiktok-vendor.policy"

const SUBJECT: unique symbol = Symbol("tiktok.shop.policy")

const REDIRECT = "http://127.0.0.1:3000/tiktok/callback"

const SCOPES = "user.info.basic,user.info.profile,user.info.stats,video.publish,video.list"

const FIELDS = "open_id,display_name,avatar_url,bio_description,is_verified,username,follower_count"

/** The vendor on the harness, with the services that change the world. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TIKTOK_VENDOR }, ...simulationProviders(TIKTOK_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TIKTOK_VENDOR>(SUBJECT))
    return { sim, world: moduleRef.get(ControlWorldService), setup: moduleRef.get(ControlSetupService) }
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const text = (value: unknown, ...names: ReadonlyArray<string | number>): string => String(at(value, ...names))

const client = ({ settings }: SimulationHarness) => ({
    client_key: settings.values.clientKey ?? "",
    client_secret: settings.values.clientSecret ?? "",
})

const openPage = async (sim: SimulationHarness): Promise<URL> => {
    const { client_key } = client(sim)
    const query = { client_key, redirect_uri: REDIRECT, scope: SCOPES, response_type: "code" }
    const { headers } = await sim.call("GET", "/v2/auth/authorize", { query })
    return new URL(headers.location ?? "")
}

/** Signs in with the shop's own account and answers the code. */
const codeOf = async (sim: SimulationHarness): Promise<string> => {
    const requestId = (await openPage(sim)).searchParams.get("request")
    const { result } = await sim.act("sign-in", { requestId, allow: true, profileId: at(sim.state, "shopProfileId") })
    return new URL(text(result, "redirectTo")).searchParams.get("code") ?? ""
}

const trade = (sim: SimulationHarness, code: string) =>
    sim.call("POST", "/v2/oauth/token", {
        form: { ...client(sim), code, grant_type: "authorization_code", redirect_uri: REDIRECT },
    })

const connect = async (sim: SimulationHarness) => {
    const { json } = await trade(sim, await codeOf(sim))
    return { authorization: `Bearer ${text(json, "access_token")}` }
}

const userOf = async (sim: SimulationHarness, headers: Record<string, string>) => {
    const { json } = await sim.call("GET", "/v2/user/info", { query: { fields: FIELDS }, headers })
    return at(json, "data", "user")
}

const publish = async (sim: SimulationHarness, headers: Record<string, string>, title: string): Promise<string> => {
    const { json } = await sim.call("POST", "/v2/post/publish/video/init", {
        headers,
        json: {
            post_info: {
                title,
                privacy_level: "SELF_ONLY",
                brand_content_toggle: false,
                brand_organic_toggle: false,
            },
            source_info: { source: "PULL_FROM_URL", video_url: "https://video.example.test/a.mp4" },
        },
    })
    return text(json, "data", "publish_id")
}

afterEach(stopSimulations)

describe("two shops at TikTok", () => {
    it("answers each token with the account of its shop, the built-in one as before", async () => {
        const { sim } = await build()
        const other = await sim.openShop({
            name: "Second",
            places: {
                tiktok: { description: "BETA", verified: true, followers: 7, fields: { handle: "second.shop" } },
            },
        })
        const [one, two] = [await connect(sim), await connect(other)]

        const [first, second] = await Promise.all([userOf(sim, one), userOf(sim, two)])

        expect(first).toMatchObject({ username: "tiemmau", is_verified: false, follower_count: 1280 })
        expect(second).toMatchObject({
            display_name: "Second",
            bio_description: "BETA",
            username: "second.shop",
            is_verified: true,
            follower_count: 7,
        })
        expect(at(first, "open_id")).not.toBe(at(second, "open_id"))
        await sim.close()
    })

    it("refuses the code and the publish of the other shop", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        const code = await codeOf(sim)
        const [one, two] = [await connect(sim), await connect(other)]
        const publishId = await publish(sim, one, "ALPHA")

        const foreignCode = await trade(other, code)
        const foreignPublish = await sim.call("POST", "/v2/post/publish/status/fetch", {
            headers: two,
            json: { publish_id: publishId },
        })

        expect(foreignCode.json).toMatchObject({ error: "invalid_grant" })
        expect(foreignPublish.json).toMatchObject({ error: { code: "invalid_publish_id" } })
        expect(JSON.stringify(sim.state)).toContain("ALPHA")
        expect(JSON.stringify(other.state)).not.toContain("ALPHA")
        await sim.close()
    })

    it("sends each webhook to the address of its shop, with that client key and person", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        // else a publish finishes by itself after some seconds
        for (const shop of [sim, other]) await shop.configure({ autoFinish: "false" })
        const [one, two] = [await connect(sim), await connect(other)]

        await sim.act("publish-finish", { publishId: await publish(sim, one, "ALPHA") })
        await other.act("publish-finish", { publishId: await publish(sim, two, "BETA") })

        const events: Array<unknown> = await Promise.all(
            sim.received.map(({ body }): Promise<unknown> => new Response(body).json()),
        )
        expect(sim.received.map(({ path }) => path)).toEqual(["/webhook", `/webhook/${other.shop}`])
        expect(events.map((event) => at(event, "client_key"))).toEqual([
            client(sim).client_key,
            client(other).client_key,
        ])
        expect(at(events[0], "user_openid")).not.toBe(at(events[1], "user_openid"))
        expect(at(sim.state, "videos", 0, "id")).not.toBe(at(other.state, "videos", 0, "id"))
        await sim.close()
    })

    it("opens the sign-in page of the shop the client key belongs to", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })

        const page = await openPage(other)

        expect(page.searchParams.get("shop")).toBe(other.shop)
        expect(at(sim.state, "signInRequests")).toEqual([])
        await sim.close()
    })
})

describe("a shop at TikTok and a world file", () => {
    it("shows the logo of the file, and keeps the app connected over a second load and a reset", async () => {
        const { sim, world, setup } = await build()
        await world.load(twoShops())
        const auth = await connect(sim)
        await publish(sim, auth, "gone")

        await world.load(twoShops())
        await setup.reset({ vendor: "tiktok" })
        const user = await userOf(sim, auth)
        const logo = await sim.call("GET", new URL(text(user, "avatar_url")).pathname)

        expect(user).toMatchObject({ display_name: "Tiem Mau", bio_description: "ALPHA description" })
        expect(logo.headers["content-type"]).toBe("image/png")
        expect(JSON.stringify(sim.state)).not.toContain("gone")
        await sim.close()
    })
})
