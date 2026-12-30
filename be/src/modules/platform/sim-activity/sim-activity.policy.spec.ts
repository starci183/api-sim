import { Test } from "@nestjs/testing"
import type { SimActivityFrame } from "./sim-activity.contracts"
import { SIM_ACTIVITY_CHANNEL, simActivityPart, simActivityTopic } from "./sim-activity.policy"

const SIM_ACTIVITY_POLICY: unique symbol = Symbol("sim-activity.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly simActivityTopic: typeof simActivityTopic
    readonly simActivityPart: typeof simActivityPart
}

const build = async (): Promise<Subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SIM_ACTIVITY_POLICY, useValue: { simActivityTopic, simActivityPart } }],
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

describe("simActivityPart", () => {
    it.each<[string, SimActivityFrame, ReturnType<typeof simActivityPart>]>([
        ["a call of a shop", callAt("s-1"), { reach: "only", only: "s-1" }],
        ["a call that is no shop's", callAt(""), { reach: "none" }],
        ["what such a call may have changed", stateAt("", "call"), { reach: "none" }],
        ["a change at a shop", stateAt("s-2", "messages"), { reach: "only", only: "s-2" }],
        ["a reset of every shop", stateAt("", "reset"), { reach: "every" }],
        ["a shop that was renamed", { type: "shops", vendor: "", shop: "s-2" }, { reach: "only", only: "s-2" }],
        ["the people, which all shops share", { type: "shops", vendor: "", shop: "" }, { reach: "every" }],
        ["the clock", { type: "clock", vendor: "", shop: "" }, { reach: "every" }],
    ])("says which readers of one shop may get %s", async (_, frame, part) => {
        const subject = await build()

        expect(subject.simActivityPart(frame)).toEqual(part)
    })
})

describe("simActivityTopic", () => {
    it("is the stream of one shop when one is asked for", async () => {
        const subject = await build()

        expect(subject.simActivityTopic("u-1", "s-1")).toEqual({
            channel: SIM_ACTIVITY_CHANNEL,
            owner: "u-1",
            part: "s-1",
        })
    })

    it("gives each account a stream of its own on the one channel", async () => {
        const subject = await build()

        expect([subject.simActivityTopic("u-1"), subject.simActivityTopic("u-2")]).toEqual([
            { channel: SIM_ACTIVITY_CHANNEL, owner: "u-1" },
            { channel: SIM_ACTIVITY_CHANNEL, owner: "u-2" },
        ])
    })
})
