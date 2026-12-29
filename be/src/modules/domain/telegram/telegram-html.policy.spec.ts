import { Test } from "@nestjs/testing"
import { readHtml } from "./telegram-html.policy"

const SUBJECT: unique symbol = Symbol("telegram.html.policy")

/** What is under test. */
interface Subject {
    readonly readHtml: typeof readHtml
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { readHtml } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the HTML of a message", () => {
    it("gives the words without tags, and one entity for each tag that covers something", async () => {
        const subject = await build()

        expect(subject.readHtml("<b>a</b><i></i> &amp; <a>b</a>")).toEqual({
            text: "a & b",
            entities: [{ type: "bold", offset: 0, length: 1 }],
        })
    })

    it("reads numbers of characters and leaves unknown names as they are", async () => {
        const subject = await build()

        expect(subject.readHtml("&#65;&#x42;&quot;&copy;&#0;").text).toBe('AB"&copy;')
    })

    it("says where a tag is wrong", async () => {
        const subject = await build()

        for (const text of ["<b", "</b>", "<b></i>", "<b>", "<table></table>", '<span class="x"></span>'])
            expect(() => subject.readHtml(text)).toThrow()
    })
})
