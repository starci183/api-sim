import { Test } from "@nestjs/testing"
import { tokenText, cursorOf, linkWith } from "./dynamics365-page.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.page.policy")

/** What the testing module hands out. */
interface Subject {
    readonly tokenText: typeof tokenText
    readonly cursorOf: typeof cursorOf
    readonly linkWith: typeof linkWith
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { tokenText, cursorOf, linkWith } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the paging tokens", () => {
    it("reads back the token it wrote and refuses another text", async () => {
        const subject = await build()
        const token = subject.tokenText({ after: ["a", "1"], until: 4 })

        await expect(subject.cursorOf("$skiptoken", token)).resolves.toEqual({ after: ["a", "1"], until: 4 })
        await expect(subject.cursorOf("$skiptoken", undefined)).resolves.toBeNull()
        await expect(subject.cursorOf("$skiptoken", "nonsense")).rejects.toMatchObject({ params: { status: 400 } })
    })

    it("puts the token into the address of the next page", async () => {
        const subject = await build()

        const link = subject.linkWith("https://x.example.test/a", new URLSearchParams("$top=1"), "$skiptoken", "t1")

        expect(link).toContain("$skiptoken=t1")
    })
})
