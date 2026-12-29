import { Test } from "@nestjs/testing"
import type { SimActivityFrame } from "./sim-activity.contracts"
import { SIM_ACTIVITY_CHANNEL, simActivityTopic } from "./sim-activity.policy"

const SIM_ACTIVITY_POLICY: unique symbol = Symbol("sim-activity.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly simActivityTopic: typeof simActivityTopic
}

const build = async (): Promise<Subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SIM_ACTIVITY_POLICY, useValue: { simActivityTopic } }],
    }).compile()
    return moduleRef.get<Subject>(SIM_ACTIVITY_POLICY)
}

const callAt = (shop: string): SimActivityFrame => ({
    type: "call",
    vendor: "zalo",
    shop,
    method: "POST",
    path: "/v3.0/oa/message/cs",
    status: 200,
})
const stateAt = (shop: string, what: string): SimActivityFrame => ({
    type: "state",
    vendor: "zalo",
    shop,
    what,
    id: null,
})

describe("simActivityTopic", () => {
    it.each<[string, SimActivityFrame, boolean]>([
        ["a call of its own", callAt("s-1"), true],
        ["a call of another shop", callAt("s-2"), false],
        ["a call that is no shop's", callAt(""), false],
        ["what such a call may have changed", stateAt("", "call"), false],
        ["a change at another shop", stateAt("s-2", "messages"), false],
        ["a reset of every shop", stateAt("", "reset"), true],
        ["another shop that was renamed", { type: "shops", vendor: "", shop: "s-2" }, false],
        ["the people, which all shops share", { type: "shops", vendor: "", shop: "" }, true],
        ["the clock", { type: "clock", vendor: "", shop: "" }, true],
    ])("says of the stream of one shop whether it takes %s", async (_, frame, isTaken) => {
        const subject = await build()

        expect(subject.simActivityTopic("u-1", "s-1").part?.takes(frame)).toBe(isTaken)
    })

    it("gives each account a stream of its own on the one channel", async () => {
        const subject = await build()

        expect([subject.simActivityTopic("u-1"), subject.simActivityTopic("u-2")]).toEqual([
            { channel: SIM_ACTIVITY_CHANNEL, owner: "u-1" },
            { channel: SIM_ACTIVITY_CHANNEL, owner: "u-2" },
        ])
    })
})
