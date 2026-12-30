import { Test } from "@nestjs/testing"
import { storedDelivery, vendorRecord } from "@tests/fixtures/builders/simulation.builder"
import { SEED_NAMES } from "@modules/platform/simulation-vendor"
import { SAMPLE_SHOP } from "./shop.policy"
import { readDocument } from "./state-upgrade.policy"

const SUBJECT: unique symbol = Symbol("simulation.state-upgrade.policy")

/** The function under test. */
interface Subject {
    readonly readDocument: typeof readDocument
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { readDocument } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the saved state", () => {
    it("of a release without shops becomes the built-in shop's, with its keys, data and webhooks", async () => {
        const subject = await build()
        const { connection: _none, ...delivery } = storedDelivery({ state: "delivered" })
        const record = { ...vendorRecord({ state: { items: [1] } }), deliveries: [delivery] }
        const old = { version: 1, profiles: [{ id: "p" }], vendors: { sample: record } }

        expect(subject.readDocument(old)).toEqual({
            version: 2,
            secrets: {},
            profiles: [{ id: "p" }],
            shops: [SAMPLE_SHOP],
            world: null,
            vendors: { sample: { "tiem-mau": { ...record, deliveries: [{ ...delivery, connection: "tiem-mau" }] } } },
        })
    })

    it("of this release is read as it stands", async () => {
        const subject = await build()
        const document = {
            version: 2,
            profiles: [{ id: "p" }],
            shops: [SAMPLE_SHOP],
            world: null,
            vendors: { sample: { "tiem-mau": vendorRecord() } },
            secrets: { "tiem-mau": { sample: { apiKeySecret: "typed-in-secret" } } },
        }

        expect(subject.readDocument(document)).toEqual(document)
    })

    it("without accounts at the vendors gets an empty list of them, in a loaded world too", async () => {
        const subject = await build()
        const { places: _none, ...older } = SAMPLE_SHOP
        const content = { posts: [], conversations: [], transactions: [] }
        const document = {
            version: 2,
            profiles: [{ id: "p" }],
            shops: [older],
            world: { name: "", people: [], shops: [{ shop: older, content }] },
            vendors: {},
        }

        expect(subject.readDocument(document)).toMatchObject({
            shops: [{ places: {} }],
            secrets: {},
            world: { shops: [{ shop: { places: {} }, content }] },
        })
    })

    it.each([
        [SEED_NAMES["p-an"], SAMPLE_SHOP.name],
        ["A name of its own", "A name of its own"],
    ])("shows the shop at TikTok where %j was kept: %j", async (name, wanted) => {
        const subject = await build()
        const { places: _none, ...older } = SAMPLE_SHOP
        const accounts = { ...older.accounts, tiktok: { ...older.accounts.tiktok, name } }
        const shops = [{ ...older, accounts }]
        const document = { version: 2, profiles: [{ id: "p" }], shops, world: null, vendors: {} }

        expect(subject.readDocument(document)?.shops[0]?.accounts.tiktok.name).toBe(wanted)
    })

    it.each([
        null,
        { version: 3, profiles: [{ id: "p" }], shops: [SAMPLE_SHOP], vendors: {} },
        { version: 2, profiles: [{ id: "p" }], shops: [], vendors: {} },
        { version: 1, profiles: [{ id: "p" }], vendors: { sample: { state: {} } } },
    ])("is none when it is %j", async (value) => {
        const subject = await build()

        expect(subject.readDocument(value)).toBeNull()
    })
})
