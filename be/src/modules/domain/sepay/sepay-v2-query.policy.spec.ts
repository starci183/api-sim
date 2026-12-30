import { Test } from "@nestjs/testing"
import { sepayV2Fault, sepayV2Paged, sepayV2Within } from "./sepay-v2-query.policy"

const SUBJECT: unique symbol = Symbol("sepay.v2.query.policy")

/** The functions under test. */
interface Subject {
    readonly sepayV2Fault: typeof sepayV2Fault
    readonly sepayV2Paged: typeof sepayV2Paged
    readonly sepayV2Within: typeof sepayV2Within
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { sepayV2Fault, sepayV2Paged, sepayV2Within } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const query = (text: string) => new URLSearchParams(text)
const rows = Array.from({ length: 45 }, (_, index) => index)

describe("the query of SePay API v2", () => {
    it("pages twenty rows unless asked, and says whether more follow", async () => {
        const subject = await build()
        expect(subject.sepayV2Paged(rows, query("")).rows).toHaveLength(20)
        expect(subject.sepayV2Paged(rows, query("page=3")).meta).toEqual({
            pagination: { total: 45, per_page: 20, current_page: 3, last_page: 3, has_more: false },
        })
        expect(subject.sepayV2Paged([], query("")).meta).toMatchObject({
            pagination: { last_page: 1, has_more: false },
        })
    })

    it.each(["per_page=101", "per_page=0", "page=x", "amount=-1", "kind=up"])("refuses %s", async (text) => {
        const subject = await build()
        expect(subject.sepayV2Fault(query(text), ["amount"], { kind: ["in"] })).not.toBe("")
    })

    it("accepts what is right", async () => {
        const subject = await build()
        expect(subject.sepayV2Fault(query("per_page=100&amount=5&kind=in"), ["amount"], { kind: ["in"] })).toBe("")
    })

    it("covers the whole day of a date without a time", async () => {
        const subject = await build()
        expect(subject.sepayV2Within("2026-01-15 23:00:00", "2026-01-15", "2026-01-15")).toBe(true)
        expect(subject.sepayV2Within("2026-01-16 00:00:00", null, "2026-01-15")).toBe(false)
    })
})
