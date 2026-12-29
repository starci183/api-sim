import { Test } from "@nestjs/testing"
import { MCP_VENDORS, mcpProviders } from "@tests/fixtures/builders/mcp.builder"
import { twoShops } from "@tests/fixtures/builders/world.builder"
import {
    ControlActionService,
    ControlSetupService,
    ControlShopService,
    ControlViewService,
    ControlWorldService,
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
    await moduleRef.init()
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
            await shops.list(shop),
            await view.vendors(shop),
            await view.lines({ shop, limit: 2000 }),
            states,
            await Promise.all(accounts),
        ])
    }
    return { moduleRef, answers }
}

describe("the answers behind the pages of one shop", () => {
    it("hold everything of that shop and no word of the other", async () => {
        const { moduleRef, answers } = await build()

        const [first, second] = [await answers(FIRST), await answers(SECOND)]

        for (const said of ["transfer", "message", "post", "question", "review"])
            expect([first.includes(`ALPHA ${said}`), second.includes(`BETA ${said}`)]).toEqual([true, true])
        expect(["BETA", SECOND, "Quan Thu Hai"].filter((word) => first.includes(word))).toEqual([])
        expect(["ALPHA", FIRST, "Tiem Mau"].filter((word) => second.includes(word))).toEqual([])
        await moduleRef.close()
    })
})
