import { Test } from "@nestjs/testing"
import { batchOperations, filled, runBatch } from "./batch.policy"

const operations = (list: Array<object>) => batchOperations({ batch: JSON.stringify(list) })

const SUBJECT: unique symbol = Symbol("meta.batch.policy")
/** The functions under test. */
interface Subject {
    readonly batchOperations: typeof batchOperations
    readonly filled: typeof filled
    readonly runBatch: typeof runBatch
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ batchOperations, filled, runBatch }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("batch", () => {
    it("takes at most fifty operations", () => {
        const one = { method: "GET", relative_url: "me" }
        expect(operations(Array.from({ length: 50 }, () => one))).toHaveLength(50)
        expect(() => operations(Array.from({ length: 51 }, () => one))).toThrow()
        expect(() => operations([])).toThrow()
        expect(() => operations([{ method: "PUT", relative_url: "me" }])).toThrow()
        expect(() => batchOperations({ batch: "[1]" })).toThrow()
    })

    it("fills references, several matches joined", async () => {
        const policy = await build()
        const results = new Map<string, unknown>([["a", { id: "7", data: [{ id: "1" }, { id: "2" }] }]])
        expect(policy.filled("x/{result=a:$.id}", results)).toBe("x/7")
        expect(policy.filled("{result=a:$.data.*.id}", results)).toBe("1,2")
        expect(policy.filled("{result=a:$.data.1.id}", results)).toBe("2")
        expect(() => policy.filled("{result=b:$.id}", results)).toThrow()
    })

    it("runs in order and leaves out what another one read", async () => {
        const policy = await build()
        const items = await policy.runBatch({
            operations: operations([
                { method: "POST", relative_url: "p/feed", body: "message=a", name: "made" },
                { method: "GET", relative_url: "{result=made:$.id}?fields=id" },
                { method: "GET", relative_url: "bad" },
            ]),
            run: (_operation, segments, params) =>
                Promise.resolve({
                    status: segments[0] === "bad" ? 400 : 200,
                    body: { id: segments.join("/"), params },
                }),
        })
        expect(items[0]).toBeNull()
        expect(items[1]).toMatchObject({ code: 200, body: '{"id":"p/feed","params":{"fields":"id"}}' })
        expect(items[2]).toMatchObject({ code: 400 })
    })
})
