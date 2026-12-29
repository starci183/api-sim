import { Test } from "@nestjs/testing"
import { SAMPLE_ACCOUNT, simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { traitsOf } from "./vendor-traits.policy"

const SUBJECT: unique symbol = Symbol("simulation.vendor-traits.policy")

/** The function under test. */
interface Subject {
    readonly traitsOf: typeof traitsOf
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { traitsOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("what a vendor has at all", () => {
    it("is a port, webhooks set in the settings and no account of a shop, unless it says otherwise", async () => {
        const subject = await build()

        expect(subject.traitsOf(simulationVendor())).toEqual({
            hasApi: true,
            hasWebhook: true,
            webhookBy: "setting",
            accountForm: null,
        })
    })

    it("is nothing but settings at a vendor without a port and webhooks", async () => {
        const subject = await build()

        expect(subject.traitsOf(simulationVendor({ portOffset: null, webhook: null }))).toMatchObject({
            hasApi: false,
            hasWebhook: false,
            webhookBy: null,
        })
    })

    it("tells who sets the webhook address and the form of the account", async () => {
        const subject = await build()
        const { webhook } = simulationVendor()
        const vendor = simulationVendor({ webhook: webhook && { ...webhook, setBy: "call" }, account: SAMPLE_ACCOUNT })

        const traits = subject.traitsOf(vendor)

        expect(traits.webhookBy).toBe("call")
        expect(traits.accountForm?.shows).toEqual(["logo", "address"])
        expect(traits.accountForm?.fields).toMatchObject([
            { key: "propertyId", pattern: "^\\d{6}$", isIdentity: true },
            { key: "code", isIdentity: false },
        ])
    })
})
