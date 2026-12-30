import { Test } from "@nestjs/testing"
import { DYNAMICS_WEBHOOK } from "./dynamics365-webhook.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.webhook.policy")

/** What the testing module hands out. */
interface Subject {
    readonly DYNAMICS_WEBHOOK: typeof DYNAMICS_WEBHOOK
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ DYNAMICS_WEBHOOK }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the webhooks of Dynamics 365", () => {
    it("waits a minute and retries once after a gateway error", async () => {
        const { DYNAMICS_WEBHOOK: policy } = await build()

        expect([policy.timeoutMs, policy.retryDelaysMs]).toEqual([60000, [60000]])
    })
})
