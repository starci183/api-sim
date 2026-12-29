import { Test } from "@nestjs/testing"
import { SIM_ACTIVITY_CHANNEL, simActivityTopic } from "./sim-activity.policy"

const SIM_ACTIVITY_POLICY: unique symbol = Symbol("sim-activity.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly simActivityTopic: typeof simActivityTopic
}

describe("simActivityTopic", () => {
    it("gives each account a stream of its own on the one channel", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SIM_ACTIVITY_POLICY, useValue: { simActivityTopic } }],
        }).compile()
        const subject = moduleRef.get<Subject>(SIM_ACTIVITY_POLICY)

        expect([subject.simActivityTopic("u-1"), subject.simActivityTopic("u-2")]).toEqual([
            { channel: SIM_ACTIVITY_CHANNEL, owner: "u-1" },
            { channel: SIM_ACTIVITY_CHANNEL, owner: "u-2" },
        ])
    })
})
