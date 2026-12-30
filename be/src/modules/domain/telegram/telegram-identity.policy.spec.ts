import { Test } from "@nestjs/testing"
import { telegramContext } from "@tests/fixtures/builders/telegram.builder"
import { botUser, matchesToken, personUser, telegramUserId, tokensIn } from "./telegram-identity.policy"

const SUBJECT: unique symbol = Symbol("telegram.identity.policy")

/** What is under test. */
interface Subject {
    readonly botUser: typeof botUser
    readonly matchesToken: typeof matchesToken
    readonly personUser: typeof personUser
    readonly telegramUserId: typeof telegramUserId
    readonly tokensIn: typeof tokensIn
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { botUser, matchesToken, personUser, telegramUserId, tokensIn } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("who is who", () => {
    it("finds every token in a text, encoded or not", async () => {
        const subject = await build()
        const secret = "sample_".repeat(5)

        expect(subject.tokensIn(`/bot123456:${secret}/getMe and 123456%3A${secret}`)).toEqual([
            `123456:${secret}`,
            `123456%3A${secret}`,
        ])
        expect(subject.tokensIn("at 12:30, 123456:short")).toEqual([])
    })

    it("compares tokens and never takes an empty one", async () => {
        const subject = await build()

        expect(subject.matchesToken("a", "a")).toBe(true)
        expect(subject.matchesToken("a", "b")).toBe(false)
        expect(subject.matchesToken("", "")).toBe(false)
    })

    it("gives each person one number, apart from the bot's", async () => {
        const subject = await build()
        const context = telegramContext()
        const { profiles, shop } = context
        const ids = profiles.map(({ id }) => subject.telegramUserId(id))

        expect(new Set([...ids, String(subject.botUser(context).id)]).size).toBe(4)
        expect(ids.every((id) => Number(id) < 2 ** 31)).toBe(true)
        expect(subject.personUser("p-an", profiles)).toMatchObject({ is_bot: false, username: "an_sim" })
        expect(subject.personUser("p-gone", profiles).first_name).toBe("Deleted")
        expect(subject.botUser({ shop, place: null, settings: { webhookUrl: "", values: {} } }).id).toBe(7_000_000_001)
    })
})
