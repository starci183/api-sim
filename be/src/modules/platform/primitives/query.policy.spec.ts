import { Test } from "@nestjs/testing"
import { commaList, idTest, isWithin, pickedMembers, positiveWhole } from "./query.policy"

const SUBJECT: unique symbol = Symbol("primitives.query")

/** The functions under test. */
interface Subject {
    readonly commaList: typeof commaList
    readonly idTest: typeof idTest
    readonly isWithin: typeof isWithin
    readonly pickedMembers: typeof pickedMembers
    readonly positiveWhole: typeof positiveWhole
}

const build = async (): Promise<Subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { commaList, idTest, isWithin, pickedMembers, positiveWhole } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("query parameters", () => {
    it("reads a whole number above zero and nothing else", async () => {
        const { positiveWhole } = await build()
        expect(["3", "0", "1.5", "x", null].map((text) => positiveWhole(text))).toEqual([3, null, null, null, null])
    })

    it("splits a comma list", async () => {
        const { commaList } = await build()
        expect([commaList("a, b"), commaList(""), commaList(null)]).toEqual([["a", "b"], null, null])
    })

    it("bounds a time only by the bounds that are times", async () => {
        const { isWithin } = await build()
        expect([isWithin(5, Number.NaN, 9), isWithin(5, 6, Number.NaN)]).toEqual([true, false])
    })

    it("keeps the named members, or all of them", async () => {
        const { pickedMembers } = await build()
        expect(pickedMembers({ a: 1, b: 2 }, ["a"])).toEqual({ a: 1 })
        expect(pickedMembers({ a: 1 }, null)).toEqual({ a: 1 })
    })

    it("tests an id against the wanted ids and the lower bound", async () => {
        const { idTest } = await build()
        const listed = idTest(["2", "3"], 2)
        const any = idTest(null, 0)
        expect([2, 3].filter((id) => listed(id))).toEqual([3])
        expect([1, 2].filter((id) => any(id))).toEqual([1, 2])
    })
})
