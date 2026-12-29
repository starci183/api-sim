import { Test } from "@nestjs/testing"
import { eachInOrder } from "./sequence.policy"

const SEQUENCE_POLICY: unique symbol = Symbol("primitives.sequence")

/** The policy under test, resolved through a testing module. */
interface SequencePolicy {
    readonly eachInOrder: typeof eachInOrder
}

const build = async (): Promise<SequencePolicy> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SEQUENCE_POLICY, useValue: { eachInOrder } }],
    }).compile()
    return moduleRef.get<SequencePolicy>(SEQUENCE_POLICY)
}

describe("eachInOrder", () => {
    it("finishes each step before the next one starts", async () => {
        const subject = await build()
        const seen: Array<string> = []

        await subject.eachInOrder([2, 1], async (item) => {
            seen.push(`start ${item}`)
            await Promise.resolve()
            seen.push(`end ${item}`)
        })

        expect(seen).toEqual(["start 2", "end 2", "start 1", "end 1"])
    })
})
