import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { dynamicsSeed } from "./dynamics365-seed.policy"
import { environmentDomain, hookAddress } from "./dynamics365-event.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.event.policy")

/** What the testing module hands out. */
interface Subject {
    readonly environmentDomain: typeof environmentDomain
    readonly hookAddress: typeof hookAddress
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { environmentDomain, hookAddress } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("what Dynamics 365 tells the app", () => {
    it("names the environment and puts the key in the address the way the settings say", async () => {
        const state = dynamicsSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())
        const subject = await build()

        expect(subject.environmentDomain(state)).toBe(`${state.environment}.crm.dynamics.com`)
        expect(
            subject.hookAddress("https://app.example.test/hook", { webhookAuth: "WebhookKey", webhookKey: "k1" }),
        ).toBe("https://app.example.test/hook?code=k1")
    })
})
