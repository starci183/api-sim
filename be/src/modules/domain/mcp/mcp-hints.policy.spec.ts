import { Test } from "@nestjs/testing"
import { toolHints } from "./mcp-hints.policy"

const SUBJECT: unique symbol = Symbol("mcp.hints.policy")

/** The function under test. */
interface Subject {
    readonly toolHints: typeof toolHints
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { toolHints } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the hints of a tool", () => {
    it("mark a reading tool as harmless and an action as one that may not be repeated", async () => {
        const subject = await build()

        expect(subject.toolHints("read")).toMatchObject({ readOnlyHint: true, destructiveHint: false })
        expect(subject.toolHints("act", true)).toMatchObject({ idempotentHint: false, openWorldHint: true })
        expect(subject.toolHints("destroy")).toMatchObject({ readOnlyHint: false, destructiveHint: true })
    })
})
