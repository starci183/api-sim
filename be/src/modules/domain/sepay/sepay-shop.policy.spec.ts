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
import { SEPAY_VENDOR } from "./sepay-vendor.policy"
import { OPERATOR } from "@tests/fixtures/builders/simulation.builder"

const SUBJECT: unique symbol = Symbol("sepay.shop.policy")

const MAIN = { bank: "VietinBank", number: "0000777701" }

const SECOND = { bank: "BIDV", number: "0000777702" }

/** The vendor on the harness, with the services that change the world. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => SEPAY_VENDOR }, ...simulationProviders(SEPAY_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof SEPAY_VENDOR>(SUBJECT))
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

const read = (sim: SimulationHarness, path: string, token = sim.settings.values.apiToken) => {
    // two calls a second are allowed: the next second starts before every call
    sim.clock.advance(1000)
    return sim.call("GET", `/userapi/${path}`, { headers: { authorization: `Bearer ${token}` } })
}

const bodies = (sim: SimulationHarness): Promise<Array<unknown>> =>
    Promise.all(sim.received.map(({ body }): Promise<unknown> => new Response(body).json()))

afterEach(stopSimulations)

describe("two shops at SePay", () => {
    it("answers each token with the accounts and transfers of its shop alone", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second", bankAccounts: [MAIN] })
        await sim.act("transfers", { amount: 1000, content: "ALPHA" })
        await other.act("transfers", { amount: 2000, content: "BETA" })

        const mine = await read(sim, "transactions/list")
        const theirs = await read(other, "transactions/list")
        const accounts = await read(other, "bankaccounts/list")
        const id = String(at(mine.json, "transactions", 0, "id"))
        const foreign = await read(other, `transactions/details/${id}`)

        expect([mine.text.includes("BETA"), theirs.text.includes("ALPHA")]).toEqual([false, false])
        expect(at(theirs.json, "transactions")).toHaveLength(1)
        expect(at(accounts.json, "bankaccounts")).toMatchObject([
            { account_number: "0000777701", bank_code: "ICB", bank_bin: "970415", label: "Second" },
        ])
        expect(foreign.status).toBe(404)
        await sim.close()
    })

    it("books a transfer on the account it names, and tells the app of the shop that owns it", async () => {
        const { sim } = await build()
        const other = await sim.openShop({ name: "Second", bankAccounts: [MAIN] })

        await sim.act("transfers", { amount: 1000, content: "ALPHA", accountId: "0000111122" })
        await other.act("transfers", { amount: 2000, content: "BETA", accountId: MAIN.number })
        const wrong = [
            () => sim.act("transfers", { amount: 3000, content: "GAMMA", accountId: MAIN.number }),
            () => other.act("transfers", { amount: 3000, content: "GAMMA", accountId: "0000111122" }),
        ]

        const sentence: unknown = expect.stringContaining("There is no bank account")
        for (const act of wrong) await expect(act()).rejects.toMatchObject({ params: { message: sentence } })
        expect(sim.received.map(({ path }) => path)).toEqual(["/webhook", `/webhook/${other.shop}`])
        expect((await bodies(sim)).map((body) => [at(body, "accountNumber"), at(body, "content")])).toEqual([
            ["0000111122", "ALPHA"],
            [MAIN.number, "BETA"],
        ])
        expect(other.state).toMatchObject({ accounts: [{ balance: 2000 }], transactions: [{ content: "BETA" }] })
        expect(JSON.stringify(sim.state)).not.toMatch(/BETA|GAMMA/)
        await sim.close()
    })

    it("refuses a token nobody holds", async () => {
        const { sim } = await build()
        await sim.openShop({ name: "Second" })

        expect((await read(sim, "transactions/list", "nobody")).status).toBe(401)
        expect((await read(sim, "transactions/list", "")).status).toBe(401)
        await sim.close()
    })
})

describe("two bank accounts of one shop at SePay", () => {
    it("are two connections: a token, an address, a key and ids of their own", async () => {
        const { sim } = await build()
        const main = await sim.openShop({ name: "Second", bankAccounts: [MAIN, SECOND] })
        const second = await main.openAccount(SECOND.number)

        await main.act("transfers", { amount: 1000, content: "ALPHA" })
        await second.act("transfers", { amount: 2000, content: "BETA" })

        const [first, last] = await bodies(sim)
        expect(sim.received.map(({ path }) => path)).toEqual([
            `/webhook/${main.shop}`,
            `/webhook/${main.shop}/${SECOND.number}`,
        ])
        expect([at(first, "gateway"), at(last, "gateway")]).toEqual(["VietinBank", "BIDV"])
        expect(at(first, "id")).not.toBe(at(last, "id"))
        expect(sim.received.map(({ headers }) => headers.authorization)).toEqual([
            `Apikey ${main.settings.values.webhookApiKey}`,
            `Apikey ${second.settings.values.webhookApiKey}`,
        ])
        expect((await read(main, "transactions/list")).text).not.toContain("BETA")
        expect((await read(second, "transactions/list")).text).not.toContain("ALPHA")
        await sim.close()
    })

    it("keep their transfers and money when an account is added, and lose those of one taken away", async () => {
        const { sim, shops, world } = await build()
        const other = await sim.openShop({ name: "Second", bankAccounts: [MAIN] })
        await other.act("transfers", { amount: 1000, content: "ALPHA" })

        await shops.update(other.shop, { bankAccounts: [{ ...MAIN, id: MAIN.number }, SECOND] })
        const kept = other.state
        await shops.update(other.shop, { bankAccounts: [{ ...SECOND, id: SECOND.number }] })

        expect(kept).toMatchObject({
            accounts: [{ key: MAIN.number, balance: 1000 }],
            transactions: [{ content: "ALPHA" }],
        })
        const second = await other.openAccount(SECOND.number)
        expect(JSON.stringify(second.state)).not.toContain("ALPHA")
        expect((await world.file(OPERATOR)).shops[1]).toMatchObject({
            transactions: [],
            bankAccounts: [{ number: SECOND.number }],
        })
        await sim.close()
    })
})

describe("SePay and a world file", () => {
    it("shows the old transfers and balances of the file, and tells them again", async () => {
        const { sim, world } = await build()
        const file = twoShops()

        await world.load(file)
        const listed = await read(sim, "transactions/list")
        const again = await world.file(OPERATOR)

        expect(at(listed.json, "transactions")).toMatchObject([
            { transaction_content: "ALPHA order 1", amount_in: "70000.00", accumulated: "170000.00" },
        ])
        expect(again.shops[0]?.bankAccounts).toMatchObject([
            { id: "main", balance: 100_000 },
            { id: "second", balance: 0 },
        ])
        expect(again.shops[0]?.transactions?.map(({ content }) => content).toSorted()).toEqual([
            "ALPHA order 1",
            "ALPHA order 2",
        ])
        expect(again.shops[1]?.transactions).toMatchObject([{ content: "BETA order 1", amount: 30_000 }])
        await sim.close()
    })

    it("keeps the token over a reset, and drops what came after", async () => {
        const { sim, setup } = await build()
        await sim.act("transfers", { amount: 1000, content: "gone" })
        const token = sim.settings.values.apiToken

        await setup.reset({ vendor: "sepay" })

        const listed = await read(sim, "transactions/list", token)
        expect(listed.status).toBe(200)
        expect(listed.text).not.toContain("gone")
        await sim.close()
    })
})
