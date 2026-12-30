import { Test } from "@nestjs/testing"
import { simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { twoShops } from "@tests/fixtures/builders/world.builder"
import { readWorld } from "./world-read.policy"

const SUBJECT: unique symbol = Symbol("simulation.world-read.policy")

/** What is under test. */
interface Subject {
    readonly readWorld: typeof readWorld
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { readWorld } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

/** Ids by counting, so a spec can name them. */
const countedIds = () => {
    let last = 0
    return () => {
        last += 1
        return `id-${last}`
    }
}

const NOW = new Date("2026-01-15T03:00:00.000Z")

describe("a world file that is read", () => {
    it("names pictures by their kept ids and gives each bank account its connection", async () => {
        const { readWorld: read } = await build()

        const vendor = simulationVendor({ account: { shows: ["logo"], fields: [] } })
        const result = read(twoShops(), NOW, [vendor], countedIds())

        const world = result.ok ? result.read.world : null
        const pictures = result.ok ? result.read.pictures : []
        expect(pictures).toHaveLength(2)
        const [one, two] = world?.shops ?? []
        expect(pictures.map(({ id }) => id)).toEqual(["id-1", "id-2"])
        expect([one, two].map((each) => each?.shop.places.sample?.logo)).toEqual(["id-1", "id-2"])
        expect(one?.shop.bankAccounts.map(({ id, connection }) => [id, connection])).toEqual([
            ["main", ""],
            ["second", "second"],
        ])
        expect(two?.content.transactions).toEqual([
            { accountId: "main", amount: 30_000, direction: "in", content: "BETA order 1", at: "-3h" },
        ])
    })

    it("gives the keys of a bank account to the connection that account leads to", async () => {
        const { readWorld: read } = await build()
        const vendor = simulationVendor({
            parts: (shop) => [...new Set(shop.bankAccounts.map(({ connection }) => connection))],
        })
        const file = twoShops()
        const [first] = file.shops
        const keys = [
            { vendor: "sample", values: { apiKey: "one" } },
            { vendor: "sample", account: "0000555502", webhookUrl: "http://127.0.0.1:9/b", values: { apiKey: "two" } },
        ]

        const result = read({ ...file, shops: [{ ...first, keys }] }, NOW, [vendor], countedIds())

        expect(result.ok && result.read.given).toEqual({
            sample: {
                "tiem-mau": { values: { apiKey: "one" } },
                "tiem-mau:second": { webhookUrl: "http://127.0.0.1:9/b", values: { apiKey: "two" } },
            },
        })
    })

    it("answers every mistake instead of the first", async () => {
        const { readWorld: read } = await build()

        const result = read(
            { ...twoShops(), people: [], shops: [{ id: "x" }] },
            NOW,
            [simulationVendor()],
            countedIds(),
        )

        expect(result.ok ? [] : result.problems.map(({ at }) => at)).toEqual(["people", "shops[0].name"])
    })
})

describe("a world file in a form the simulator does not have", () => {
    it.each<[object, string, string]>([
        [{ accounts: {} }, "shops[0].accounts", "accounts"],
        [{ facebook: { name: "Page" } }, "shops[0].facebook", "facebook"],
        [{ zalo: { name: "OA" } }, "shops[0].zalo", "zalo"],
        [{ places: { meta: { handle: "shop" } } }, "shops[0].places.meta.handle", "handle"],
    ])("is refused where it stands, naming the key of %j", async (old, at, name) => {
        const { readWorld: read } = await build()
        const file = twoShops()
        const [first, second] = file.shops

        const result = read({ ...file, shops: [{ ...first, ...old }, second] }, NOW, [], countedIds())

        expect(result).toMatchObject({ ok: false, problems: [{ at, code: "unknown", values: { name } }] })
    })
})
