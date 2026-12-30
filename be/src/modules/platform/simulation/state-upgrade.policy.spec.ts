import { Test } from "@nestjs/testing"
import { storedDelivery, vendorRecord } from "@tests/fixtures/builders/simulation.builder"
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
