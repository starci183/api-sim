import { Test } from "@nestjs/testing"
import { ControlSetupService, ControlShopService, ControlWorldService } from "@modules/platform/simulation"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { twoShops } from "@tests/fixtures/builders/world.builder"
import { GOOGLE_VENDOR } from "./google-vendor.policy"
import { OPERATOR } from "@tests/fixtures/builders/simulation.builder"

const SUBJECT: unique symbol = Symbol("google.shop.policy")

const REDIRECT = "http://127.0.0.1:3000/google/callback"

const EVENTS = "/calendar/v3/calendars/primary/events"

/** The vendor on the harness, with the services that change the world. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => GOOGLE_VENDOR }, ...simulationProviders(GOOGLE_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof GOOGLE_VENDOR>(SUBJECT))
    return {
        sim,
        shops: moduleRef.get(ControlShopService),
        world: moduleRef.get(ControlWorldService),
        setup: moduleRef.get(ControlSetupService),
    }
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const text = (value: unknown, ...names: ReadonlyArray<string | number>): string => String(at(value, ...names))

const client = ({ settings }: SimulationHarness) => ({
    client_id: settings.values.clientId ?? "",
    client_secret: settings.values.clientSecret ?? "",
})

const openPage = async (sim: SimulationHarness, scope = "https://www.googleapis.com/auth/calendar"): Promise<URL> => {
    const { headers } = await sim.call("GET", "/o/oauth2/v2/auth", {
        query: {
            client_id: client(sim).client_id,
            redirect_uri: REDIRECT,
            response_type: "code",
            scope,
            access_type: "offline",
        },
    })
    return new URL(headers.location ?? "")
}

const codeOf = async (sim: SimulationHarness): Promise<string> => {
    const requestId = (await openPage(sim)).searchParams.get("request")
    const { result } = await sim.act("sign-in", { requestId, allow: true, profileId: "p-an" })
    return new URL(text(result, "redirectTo")).searchParams.get("code") ?? ""
}

const trade = (sim: SimulationHarness, form: Record<string, string>) =>
    sim.call("POST", "/token", { form: { ...client(sim), ...form } })

/** Connects an app of this shop as one and the same person. */
const connect = async (sim: SimulationHarness) => {
    const code = await codeOf(sim)
    const { json } = await trade(sim, { code, grant_type: "authorization_code", redirect_uri: REDIRECT })
    return {
        headers: { authorization: `Bearer ${text(json, "access_token")}` },
        renewal: text(json, "refresh_token"),
    }
}

const addEvent = (sim: SimulationHarness, headers: Record<string, string>, summary: string) =>
    sim.call("POST", EVENTS, {
        headers,
        json: {
            summary,
            start: { dateTime: "2026-01-16T03:00:00Z" },
            end: { dateTime: "2026-01-16T04:00:00Z" },
        },
    })

afterEach(stopSimulations)

describe("two shops at Google", () => {
    it("keep what their apps write apart, for the same person at the same time", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        const [one, two] = [await connect(sim), await connect(other)]

        await Promise.all([addEvent(sim, one.headers, "ALPHA"), addEvent(sim, two.headers, "BETA")])
        const first = await sim.call("GET", EVENTS, { headers: one.headers })
        const second = await sim.call("GET", EVENTS, { headers: two.headers })

        expect([first.text.includes("ALPHA"), first.text.includes("BETA")]).toEqual([true, false])
        expect([second.text.includes("ALPHA"), second.text.includes("BETA")]).toEqual([false, true])
        expect(at(second.json, "items")).toHaveLength(1)
        await sim.close()
    })

    it("refuses the code and the refresh token of the other shop's client", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        const { renewal } = await connect(sim)
        const code = await codeOf(sim)

        const foreignCode = await trade(other, { code, grant_type: "authorization_code", redirect_uri: REDIRECT })
        const { client_id, client_secret } = client(other)
        const foreignToken = await sim.call("POST", "/token", {
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(renewal)}&client_id=${client_id}&client_secret=${client_secret}`,
        })

        expect([foreignCode.json, foreignToken.json]).toMatchObject([
            { error: "invalid_grant" },
            { error: "invalid_grant" },
        ])
        await sim.close()
    })

    it("sends the notice of a watch to the address that watch named", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        const [one, two] = [await connect(sim), await connect(other)]
        const watch = (headers: Record<string, string>, id: string) =>
            sim.call("POST", `${EVENTS}/watch`, {
                headers,
                json: { id, type: "web_hook", address: `http://127.0.0.1:9/watch/${id}` },
            })
        await watch(one.headers, "alpha")
        await watch(two.headers, "beta")
        sim.received.splice(0)

        await addEvent(sim, two.headers, "BETA")

        expect(sim.received.map(({ path }) => path)).toEqual(["/watch/beta"])
        await sim.close()
    })

    it("opens the sign-in page of the shop the client id belongs to", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })

        const page = await openPage(other)

        expect(page.searchParams.get("shop")).toBe(other.shop)
        expect(at(sim.state, "signInRequests")).toEqual([])
        await sim.close()
    })
})

/** The first lists of an app that reads the reviews of a business, as this person. */
const business = async (sim: SimulationHarness, profileId = "p-an") => {
    const page = await openPage(sim, "https://www.googleapis.com/auth/business.manage")
    const { result } = await sim.act("sign-in", { requestId: page.searchParams.get("request"), allow: true, profileId })
    const code = new URL(text(result, "redirectTo")).searchParams.get("code") ?? ""
    const { json } = await trade(sim, { code, grant_type: "authorization_code", redirect_uri: REDIRECT })
    const headers = { authorization: `Bearer ${text(json, "access_token")}` }
    const get = (path: string, query: Record<string, string> = {}) => sim.call("GET", path, { headers, query })
    const account = text((await get("/v1/accounts")).json, "accounts", 0, "name")
    const readMask = "name,title,phoneNumbers,storefrontAddress"
    const locations = await get(`/v1/${account}/locations`, { readMask })
    const location = text(locations.json, "locations", 0, "name")
    const reviews = await get(`/v4/${account}/${location}/reviews`)
    return { get, account, location, locations: at(locations.json, "locations"), reviews: reviews.json }
}

describe("the business location of a shop", () => {
    it("is the shop's own, for whoever signs in at its app, and closed to the other shop's app", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })

        const [one, two, helper] = [await business(sim), await business(other), await business(other, "p-binh")]
        const foreign = await two.get(`/v1/${one.location}`, { readMask: "name" })

        expect(one.location).toBe("locations/10000000000000000001")
        expect(at(one.reviews, "totalReviewCount")).toBe(5)
        expect(two.locations).toEqual([{ name: two.location, title: "Second" }])
        expect(two.reviews).toEqual({})
        expect(helper.locations).toEqual(two.locations)
        expect(foreign.status).toBe(403)
        await sim.close()
    })

    it("shows what the shop is called at Google, its phone and its address", async () => {
        const { sim, shops } = await build()
        const google = { name: "New name", phone: "0900000009", address: "1 Road, Town" }
        await shops.update(sim.shop, { places: { google } })

        const { locations, reviews } = await business(sim)

        expect(locations).toEqual([
            {
                name: "locations/10000000000000000001",
                title: "New name",
                phoneNumbers: { primaryPhone: "+84 900 000 009" },
                storefrontAddress: {
                    regionCode: "VN",
                    languageCode: "vi",
                    administrativeArea: "Town",
                    addressLines: ["1 Road"],
                },
            },
        ])
        expect(at(reviews, "totalReviewCount")).toBe(5)
        await sim.close()
    })

    it("has the reviews of a loaded file, gives them back in a download and again after a reset", async () => {
        const { sim, world, setup } = await build()
        const file = twoShops()
        const reviews = [
            { name: "A customer", stars: 5, at: "-3d" },
            { stars: 2, text: "Slow", at: "-3d" },
            { person: "p-an", stars: 4, text: "Good", at: "-2d", reply: { text: "Thanks", at: "-1d" } },
        ]
        await world.load({
            ...file,
            shops: file.shops.map((shop, index) => (index === 0 ? { ...shop, reviews } : shop)),
        })

        const listed = await business(sim)
        const locationId = listed.location.split("/")[1]
        await sim.act("reviews", { locationId, profileId: "p-binh", stars: 1, comment: "gone" })
        const saved = await world.file(OPERATOR)
        await setup.reset({ vendor: "google" })
        const again = await business(sim)

        expect(at(listed.reviews, "reviews")).toMatchObject([
            { reviewer: { displayName: "Nguyen Van An" }, starRating: "FOUR", reviewReply: { comment: "Thanks" } },
            { reviewer: { isAnonymous: true }, comment: "Slow" },
            { reviewer: { displayName: "A customer" }, starRating: "FIVE" },
        ])
        expect(saved.shops[0]?.reviews?.map(({ person, name, stars }) => [person, name, stars])).toEqual([
            [undefined, "A customer", 5],
            [undefined, undefined, 2],
            ["p-an", undefined, 4],
            ["p-binh", undefined, 1],
        ])
        expect(saved.shops[1]?.reviews).toEqual([])
        expect(at(again.reviews, "totalReviewCount")).toBe(3)
        await sim.close()
    })
})

describe("a shop at Google and a world file", () => {
    it("keeps the app connected over a second load and a reset, and drops what it wrote", async () => {
        const { sim, world, setup } = await build()
        const file = { ...twoShops(), people: [{ id: "p-an", name: "Nguyen Van An" }] }
        await world.load(file)
        const auth = await connect(sim)
        await addEvent(sim, auth.headers, "gone")

        await world.load(file)
        await setup.reset({ vendor: "google" })
        const listed = await sim.call("GET", EVENTS, { headers: auth.headers })

        expect(listed.status).toBe(200)
        expect(listed.text).not.toContain("gone")
        await sim.close()
    })
})
