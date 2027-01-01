import { Test } from "@nestjs/testing"
import { ControlSetupService, ControlWorldService } from "@modules/platform/simulation"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { pngUrl, twoShops } from "@tests/fixtures/builders/world.builder"
import { ZALO_VENDOR } from "./zalo-vendor.policy"
import { OPERATOR } from "@tests/fixtures/builders/simulation.builder"

const SUBJECT: unique symbol = Symbol("zalo.shop.policy")

const REDIRECT = "http://127.0.0.1:3000/zalo/callback"

/** The vendor on the harness, with the services that change the world. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ZALO_VENDOR }, ...simulationProviders(ZALO_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof ZALO_VENDOR>(SUBJECT))
    return { sim, world: moduleRef.get(ControlWorldService), setup: moduleRef.get(ControlSetupService) }
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const text = (value: unknown, ...names: ReadonlyArray<string | number>): string => String(at(value, ...names))

const openPage = (sim: SimulationHarness) =>
    sim.call("GET", "/v4/oa/permission", {
        query: { app_id: sim.settings.values.appId ?? "", redirect_uri: REDIRECT },
    })

const codeOf = async (sim: SimulationHarness): Promise<string> => {
    const screen = new URL((await openPage(sim)).headers.location ?? "")
    const { result } = await sim.act("sign-in", { requestId: screen.searchParams.get("request"), allow: true })
    return new URL(text(result, "redirectTo")).searchParams.get("code") ?? ""
}

const trade = (sim: SimulationHarness, form: Record<string, string>, secret = sim.settings.values.appSecret ?? "") =>
    sim.call("POST", "/v4/oa/access_token", {
        headers: { secret_key: secret },
        form: { app_id: sim.settings.values.appId ?? "", grant_type: "authorization_code", ...form },
    })

/** Connects an app of this shop and answers the header its calls carry. */
const connect = async (sim: SimulationHarness) => {
    const { json } = await trade(sim, { code: await codeOf(sim) })
    return { access_token: text(json, "access_token") }
}

const read = (sim: SimulationHarness, path: string, headers: Record<string, string>) =>
    sim.call("GET", path, { headers })

afterEach(stopSimulations)

describe("two shops at Zalo", () => {
    it("answers each app with the account its token belongs to, at the same time", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second", places: { zalo: { description: "BETA", verified: false } } })
        const [one, two] = [await connect(sim), await connect(other)]

        const [first, second] = await Promise.all([read(sim, "/v2.0/oa/getoa", one), read(sim, "/v2.0/oa/getoa", two)])
        const customers = await read(sim, "/v3.0/oa/user/getlist", two)

        expect(first.json).toMatchObject({ data: { oa_id: "4000000000000000001", is_verified: true, num_follower: 1 } })
        expect(second.json).toMatchObject({ data: { name: "Second", description: "BETA", is_verified: false } })
        expect(text(second.json, "data", "oa_id")).toMatch(/^4\d{18}$/)
        expect(text(second.json, "data", "oa_id")).not.toBe("4000000000000000001")
        expect(customers.json).toMatchObject({ data: { total: 0, users: [] } })
        await sim.close()
    })

    it("refuses the code, the secret and the customers of the other shop", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })
        const code = await codeOf(sim)
        const [one, two] = [await connect(sim), await connect(other)]
        const listed = await read(sim, "/v3.0/oa/user/getlist", one)
        const recipient = { user_id: at(listed.json, "data", "users", 0, "user_id") }

        const foreignCode = await trade(other, { code })
        const foreignSecret = await trade(other, { code }, sim.settings.values.appSecret)
        const foreignCustomer = await sim.call("POST", "/v3.0/oa/message/cs", {
            headers: two,
            json: { recipient, message: { text: "BETA answer" } },
        })

        expect(foreignCode.json).toMatchObject({ error: -14019 })
        expect(foreignSecret.json).toMatchObject({ error: -14004 })
        expect(at(foreignCustomer.json, "error")).toBe(-201)
        expect(JSON.stringify(sim.state)).not.toContain("BETA answer")
        await sim.close()
    })

    it("sends each webhook to the address of its shop, with that app's id and signature", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })

        await sim.act("messages", { profileId: "p-an", text: "ALPHA" })
        await other.act("messages", { profileId: "p-an", text: "BETA" })

        const [first, second] = sim.received
        const bodies: Array<unknown> = await Promise.all(
            sim.received.map(({ body }): Promise<unknown> => new Response(body).json()),
        )
        expect([first?.path, second?.path]).toEqual(["/webhook", `/webhook/${other.shop}`])
        expect(bodies.map((body) => at(body, "app_id"))).toEqual([
            sim.settings.values.appId,
            other.settings.values.appId,
        ])
        expect(at(bodies[0], "sender", "id")).not.toBe(at(bodies[1], "sender", "id"))
        expect([first?.body.includes("BETA"), second?.body.includes("ALPHA")]).toEqual([false, false])
        await sim.close()
    })

    it("shows the permission page of the shop the app id belongs to", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second" })

        const page = await openPage(other)

        expect(new URL(page.headers.location ?? "").searchParams.get("shop")).toBe(other.shop)
        expect(at(other.state, "signInRequests")).toHaveLength(1)
        expect(at(sim.state, "signInRequests")).toEqual([])
        await sim.close()
    })
})

describe("a shop at Zalo and a world file", () => {
    it("shows the logo and the old conversation of the file, and tells both again", async () => {
        const { sim, world } = await build()
        const file = twoShops()
        const messages = [
            { from: "customer" as const, text: "ALPHA question", at: "-3h" },
            { from: "shop" as const, picture: "blue", at: "-2h" },
        ]
        const conversations = [{ on: "zalo" as const, person: "p-an", messages }]

        await world.load({
            ...file,
            shops: file.shops.map((shop, index) => (index === 0 ? { ...shop, conversations } : shop)),
        })
        const auth = await connect(sim)
        const account = await read(sim, "/v2.0/oa/getoa", auth)
        const logo = await sim.call("GET", new URL(text(account.json, "data", "avatar")).pathname)
        const again = await world.file(OPERATOR)

        expect(account.json).toMatchObject({ data: { num_follower: 40, description: "ALPHA description" } })
        expect(logo.headers["content-type"]).toBe("image/png")
        const told = at(again.shops[0]?.conversations, 0, "messages")
        expect(told).toMatchObject([{ from: "customer", text: "ALPHA question" }, { from: "shop" }])
        expect(again.pictures?.[text(told, 1, "picture")]).toBe(pngUrl([20, 90, 160]))
        expect(again.shops[1]?.conversations).toEqual([])
        await sim.close()
    })

    it("keeps the app connected over a reset, and drops what it wrote", async () => {
        const { sim, setup } = await build()
        const auth = await connect(sim)
        await sim.act("messages", { profileId: "p-binh", text: "gone" })

        await setup.reset({ vendor: "zalo" })

        await expect(read(sim, "/v2.0/oa/getoa", auth)).resolves.toMatchObject({ json: { error: 0 } })
        expect(JSON.stringify(sim.state)).not.toContain("gone")
        await sim.close()
    })
})
