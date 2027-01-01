import { Test } from "@nestjs/testing"
import { startModule, stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { MCP_VENDORS, mcpClient, mcpProviders } from "@tests/fixtures/builders/mcp.builder"
import {
    AN,
    OPERATOR,
    SECRET_ACCOUNT,
    simulationOptions,
    simulationVendor,
} from "@tests/fixtures/builders/simulation.builder"
import { twoShops } from "@tests/fixtures/builders/world.builder"
import {
    ControlActionService,
    ControlSetupService,
    ControlShopService,
    ControlViewService,
    ControlWorldService,
    SIMULATION_OPTIONS,
    WebhookSenderService,
} from "@modules/platform/simulation"

/** What a page that shows one shop reads, over the whole simulator: no answer may hold a word of another shop. */

const FIRST = "tiem-mau"

const SECOND = "quan-thu-hai"

type WorldFile = ReturnType<typeof twoShops>

type WorldFileShop = WorldFile["shops"][number]

/** The old posts and conversations of a shop, each with its word. */
const withStories = (shop: WorldFileShop, word: string): WorldFileShop => ({
    ...shop,
    posts: [
        {
            on: "facebook",
            text: `${word} post`,
            at: "-2d",
            comments: [{ from: "p-an", text: `${word} comment`, at: "-1d" }],
        },
    ],
    conversations: [
        { on: "zalo", person: "p-an", messages: [{ from: "customer", text: `${word} question`, at: "-5h" }] },
        { on: "facebook", person: "p-an", messages: [{ from: "customer", text: `${word} question`, at: "-4h" }] },
        { on: "telegram", person: "p-an", messages: [{ from: "customer", text: `${word} question`, at: "-3h" }] },
    ],
    reviews: [{ person: "p-binh", stars: 4, text: `${word} review`, at: "-6h" }],
})

/** Two shops with old data, and one of each new thing done at both of them. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: mcpProviders() }).compile()
    await startModule(moduleRef)
    const actions = moduleRef.get(ControlActionService)
    const setup = moduleRef.get(ControlSetupService)
    const file = twoShops()
    await moduleRef.get(ControlWorldService).load({
        ...file,
        shops: file.shops.map((shop, index) => withStories(shop, index === 0 ? "ALPHA" : "BETA")),
    })
    for (const [shop, word] of [
        [FIRST, "ALPHA"],
        [SECOND, "BETA"],
    ] as const) {
        for (const { id } of MCP_VENDORS)
            await setup.app(id, { webhookUrl: `http://127.0.0.1:9/hook/${word}` }, { shop })
        await actions.run("sepay", "transfers", { amount: 1000, content: `${word} transfer` }, { shop })
        await actions.run("zalo", "messages", { profileId: "p-an", text: `${word} message` }, { shop })
        await actions.run("telegram", "messages", { profileId: "p-an", text: `${word} message` }, { shop })
        await actions.run("meta", "messages", { profileId: "p-an", text: `${word} message` }, { shop })
    }
    await moduleRef.get(WebhookSenderService).settled()
    const shops = moduleRef.get(ControlShopService)
    const view = moduleRef.get(ControlViewService)
    /** Every answer the pages of one shop read, as one text. */
    const answers = async (shop: string): Promise<string> => {
        const states = await Promise.all(MCP_VENDORS.map(({ id }) => view.vendor(id, { shop })))
        const accounts = states.flatMap(({ id, accounts: own }) =>
            own.filter((account) => account !== "").map((account) => view.vendor(id, { shop, account })),
        )
        return JSON.stringify([
            await shops.list(OPERATOR, shop),
            await view.vendors(shop),
            await view.lines({ shop, limit: 2000 }),
            states,
            await Promise.all(accounts),
        ])
    }
    return { answers }
}

/** Every text a person wrote in some data: more than one word. */
const wordsIn = (value: unknown): Array<string> => {
    if (typeof value === "string") return value.trim().includes(" ") ? [value] : []
    return typeof value === "object" && value !== null ? Object.values(value).flatMap((part) => wordsIn(part)) : []
}

/**
 * What every shop has from the start, since no app can make it: the lead form with the kind of its Page, the approved
 * templates, the rooms of a hotel, the chart of accounts of the books, and the branch, the seller and the goods of a shop system.
 */
const EQUIPMENT: Readonly<Record<string, number>> = {
    meta: 2,
    zalo: 3,
    trip: 2,
    traveloka: 4,
    kiotviet: 9,
    haravan: 12,
    sapo: 15,
    misa: 28,
}

afterEach(stopSimulations)

describe("a shop somebody made by hand", () => {
    it.each(MCP_VENDORS.map(({ id }) => id))("starts at %s with its own name and nothing of the sample", async (id) => {
        const moduleRef = await Test.createTestingModule({ providers: mcpProviders() }).compile()
        await startModule(moduleRef)
        const view = moduleRef.get(ControlViewService)
        const { id: shop } = await moduleRef.get(ControlShopService).create({ name: "Quan Thu Hai" }, OPERATOR)

        const sample = await view.vendor(id)
        const made = await view.vendor(id, { shop })

        const copied = wordsIn(made.state).filter((text) => wordsIn(sample.state).includes(text))
        expect(wordsIn(sample.state)).not.toEqual([])
        expect(copied).toHaveLength(EQUIPMENT[id] ?? 0)
    })
})

describe("the shop a person starts with", () => {
    it.each(MCP_VENDORS.map(({ id }) => id))("opens at %s with what the built-in shop has", async (id) => {
        const alone = simulationOptions({ vendors: [...MCP_VENDORS], operators: [] })
        const moduleRef = await Test.createTestingModule({
            providers: [...mcpProviders(), { provide: SIMULATION_OPTIONS, useValue: alone }],
        }).compile()
        await startModule(moduleRef)
        const view = moduleRef.get(ControlViewService)
        const [started] = await moduleRef.get(ControlShopService).list(AN)

        const sample = await view.vendor(id)
        const own = await view.vendor(id, { shop: started?.id })

        expect(started?.id).not.toBe(sample.shop)
        expect(JSON.stringify(own.state).length).toBeGreaterThan(JSON.stringify(sample.state).length / 2)
        expect(wordsIn(own.state).length).toBeGreaterThanOrEqual(wordsIn(sample.state).length / 2)
    })
})

describe("the answers behind the pages of one shop", () => {
    it("hold everything of that shop and no word of the other", async () => {
        const { answers } = await build()

        const [first, second] = [await answers(FIRST), await answers(SECOND)]

        for (const said of ["transfer", "message", "post", "question", "review"])
            expect([first.includes(`ALPHA ${said}`), second.includes(`BETA ${said}`)]).toEqual([true, true])
        expect(["BETA", SECOND, "Quan Thu Hai"].filter((word) => first.includes(word))).toEqual([])
        expect(["ALPHA", FIRST, "Tiem Mau"].filter((word) => second.includes(word))).toEqual([])
    })
})

describe("a secret somebody typed in for a shop", () => {
    it("is told by no tool, only whether it is set", async () => {
        const secret = "typed-in-secret-WXYZ"
        const vendor = simulationVendor({ account: SECRET_ACCOUNT })
        const moduleRef = await Test.createTestingModule({ providers: mcpProviders([vendor]) }).compile()
        const { call } = await mcpClient(moduleRef)
        const places = { sample: { fields: { apiKeySecret: secret } } }

        const set = await call("update_shop", { shop: FIRST, places })
        const refused = await call("update_shop", {
            shop: FIRST,
            places: { sample: { fields: { propertyId: secret } } },
        })
        const read = await Promise.all([
            call("list_shops", {}),
            call("list_vendors", {}),
            call("get_vendor", { vendor: "sample" }),
            call("read_log", {}),
        ])

        expect([set.isError, refused.isError]).toEqual([false, true])
        expect(set.text).toContain('"apiKeySecret":true')
        expect([set, refused, ...read].filter(({ text }) => text.includes("WXYZ"))).toEqual([])
    })
})
