import { eachInOrder } from "@modules/platform/primitives"
import { callDbFunction } from "@modules/platform/database"
import { useTestWorld } from "../../world/use-test-world"

const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }

const AS_CLIENT = { headers: { accept: "application/json, text/event-stream" } }

/** What the sign-up door answers. */
interface SignedIn {
    readonly accessToken: string
}

/** What the key door answers. */
interface MadeKey {
    readonly id: string
    readonly key: string
}

/** What the spec reads of a shop. */
interface Shop {
    readonly id: string
    readonly name: string
    readonly madeByKey?: string
}

/** What an action answers. */
interface Ran {
    readonly deliveryIds: ReadonlyArray<string>
}

/** What a story answers. */
interface Story {
    readonly id: string
}

/** One tool of the list, or one part of an answer. */
interface Named {
    readonly name?: string
    readonly text?: string
}

/** What the server says of one request. */
interface RpcResult {
    readonly tools?: ReadonlyArray<Named>
    readonly content?: ReadonlyArray<Named>
    readonly isError?: boolean
}

/** The answer of the MCP door. */
interface RpcBody {
    readonly result: RpcResult
}

/** One tool called about what a person made, and what a key may get of it. */
interface Aim {
    readonly args: object
    readonly gets: "NOT_FOUND" | "FORBIDDEN" | "answered"
}

/** What the aims are made of. */
interface Theirs {
    readonly shop: string
    readonly delivery: string
    readonly story: string
    readonly run: string
}

/** Every tool of the server with what a key may do with it; a tool that is not here fails the walk. */
const aimsAt = ({ shop, delivery, story, run }: Theirs): Readonly<Record<string, Aim>> => ({
    list_vendors: { args: { shop }, gets: "NOT_FOUND" },
    get_vendor: { args: { vendor: "meta", shop }, gets: "NOT_FOUND" },
    get_origins: { args: {}, gets: "answered" },
    list_actions: { args: {}, gets: "answered" },
    read_log: { args: { shop }, gets: "NOT_FOUND" },
    read_clock: { args: {}, gets: "FORBIDDEN" },
    list_profiles: { args: {}, gets: "FORBIDDEN" },
    set_webhook: { args: { vendor: "meta", shop, webhookUrl: "http://127.0.0.1:9/taken" }, gets: "NOT_FOUND" },
    run_action: {
        args: { vendor: "meta", action: "messages", shop, input: { profileId: "p-an", text: "Hello" } },
        gets: "NOT_FOUND",
    },
    set_mode: { args: { vendor: "meta", shop, mode: "slow" }, gets: "NOT_FOUND" },
    set_retry_speed: { args: { vendor: "meta", shop, speed: "fast" }, gets: "NOT_FOUND" },
    replay_webhook: { args: { deliveryId: delivery }, gets: "NOT_FOUND" },
    move_clock: { args: { forwardMs: 1 }, gets: "FORBIDDEN" },
    create_profile: { args: { name: "Nobody" }, gets: "FORBIDDEN" },
    reset_data: { args: { shop }, gets: "FORBIDDEN" },
    list_shops: { args: {}, gets: "answered" },
    create_shop: { args: { name: "The key's shop" }, gets: "answered" },
    update_shop: { args: { shop, name: "Taken over" }, gets: "NOT_FOUND" },
    delete_shop: { args: { shop }, gets: "NOT_FOUND" },
    load_world: { args: { world: { apiSimWorld: 1, people: [], shops: [] } }, gets: "FORBIDDEN" },
    load_sample_world: { args: {}, gets: "FORBIDDEN" },
    list_scenarios: { args: {}, gets: "answered" },
    play_scenario: { args: { scenario: story, shop }, gets: "NOT_FOUND" },
    read_scenario_run: { args: { run }, gets: "NOT_FOUND" },
    stop_scenario_run: { args: { run }, gets: "NOT_FOUND" },
})

/** What one tool call said. */
interface Answered {
    readonly isError: boolean
    readonly text: string
}

/** What a call came to: what it said when it was refused. */
const outcomeOf = (answer: Answered): string => (answer.isError ? answer.text : "answered")

/** The line of a tool that did not do as the list says, or nothing. */
const offList = (name: string, aim: Aim | undefined, answer: Answered, shop: string): string => {
    const isAsSaid = aim !== undefined && outcomeOf(answer).includes(aim.gets) && !answer.text.includes(shop)
    return isAsSaid ? "" : `${name}: ${answer.text.slice(0, 200)}`
}

/** A person with one shop, a delivery and a story of it, and the MCP calls of an access key of theirs. */
const stage = async (world: ReturnType<typeof useTestWorld>, email: string) => {
    const { api } = world.apps.api
    const credentials = { email, password: "a-password-for-this-run" }
    const { body } = await api.post<SignedIn>("/auth/signup", credentials, FROM_SCREENS)
    const session = api.as(body.accessToken)
    const made = await session.post<MadeKey>("/mcp-keys", { name: "assistant" }, FROM_SCREENS)
    const key = api.as(made.body.key)
    const rpc = (method: string, params: object) =>
        key.post<RpcBody>("/mcp", { jsonrpc: "2.0", id: 1, method, params }, AS_CLIENT)
    const call = async (name: string, args: object) => {
        const { body: answer } = await rpc("tools/call", { name, arguments: args })
        return { isError: answer.result.isError === true, text: answer.result.content?.[0]?.text ?? "" }
    }
    const { body: own } = await session.post<Shop>("/_sim/shops", { name: "A person's shop" })
    await session.put(`/_sim/app/sepay?shop=${own.id}`, { webhookUrl: "http://127.0.0.1:9/theirs" })
    const { body: ran } = await session.post<Ran>(`/_sim/sepay/transfers?shop=${own.id}`, {
        amount: 1000,
        content: "Theirs",
    })
    const { body: stories } = await session.get<ReadonlyArray<Story>>("/_sim/scenarios?vendor=meta")
    const story = stories[0]?.id ?? ""
    const { body: run } = await session.post<Story>(`/_sim/scenarios/${story}/runs`, { shop: own.id })
    const theirs = { shop: own.id, delivery: ran.deliveryIds[0] ?? "", story, run: run.id }
    return { session, rpc, call, keyId: made.body.id, theirs }
}

describe("what an access key does over MCP", () => {
    const world = useTestWorld({ apps: ["api"] })

    it("has every tool on the list, and none reaches what the person made", async () => {
        const { rpc, call, theirs, session } = await stage(world, "mcp-scope@e2e.test")
        const aims = aimsAt(theirs)
        const listed = await rpc("tools/list", {})
        const names = (listed.body.result.tools ?? []).map((tool) => tool.name ?? "")
        const answers: Array<string> = []

        await eachInOrder(names, async (name) => {
            const aim = aims[name]
            const answer = await call(name, aim?.args ?? {})
            answers.push(offList(name, aim, answer, theirs.shop))
        })
        const { body: kept } = await session.get<ReadonlyArray<Shop>>("/_sim/shops")

        expect(theirs.delivery).not.toBe("")
        expect([...names].sort()).toEqual(Object.keys(aims).sort())
        expect(answers.filter((answer) => answer !== "")).toEqual([])
        expect(kept.find((shop) => shop.id === theirs.shop)?.name).toBe("A person's shop")
        expect(
            await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["mcp-scope@e2e.test"]),
        ).toHaveLength(1)
    })

    it("works on the shops the key made, three at most", async () => {
        const { call, keyId, theirs, session } = await stage(world, "mcp-own@e2e.test")

        const none = await call("list_vendors", {})
        const first = await call("create_shop", { name: "First" })
        await call("set_webhook", { vendor: "sepay", webhookUrl: "http://127.0.0.1:9/mine" })
        const sent = await call("run_action", {
            vendor: "sepay",
            action: "transfers",
            input: { amount: 1000, content: "Mine" },
        })
        const log = await call("read_log", {})
        const { body: mine } = await session.get<ReadonlyArray<Shop>>("/_sim/shops")
        const own = mine.filter((shop) => shop.madeByKey === keyId).map((shop) => shop.id)
        const deliveryId = /dlv_\w+/u.exec(sent.text)?.[0] ?? ""
        const again = await call("replay_webhook", { deliveryId })
        await call("create_shop", { name: "Second" })
        await call("create_shop", { name: "Third" })
        const fourth = await call("create_shop", { name: "Fourth" })
        const listed = await call("list_shops", {})
        const removed = await call("delete_shop", { shop: own[0] })

        expect(none.text).toContain("NOT_FOUND")
        expect([first.isError, sent.isError, log.isError, again.isError, removed.isError]).toEqual(
            Array.from({ length: 5 }, () => false),
        )
        expect(log.text).toContain("Mine")
        expect(log.text).not.toContain("Theirs")
        expect(fourth.text).toContain("already has 3 shops")
        expect(listed.text).not.toContain(theirs.shop)
        expect(await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["mcp-own@e2e.test"])).toHaveLength(
            1,
        )
    })
})
