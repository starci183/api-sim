import { Test } from "@nestjs/testing"
import { telegramContext } from "@tests/fixtures/builders/telegram.builder"
import { runMethod } from "./telegram-method.policy"

const SUBJECT: unique symbol = Symbol("telegram.method.policy")

/** What is under test. */
interface Subject {
    readonly runMethod: typeof runMethod
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { runMethod } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const none = () => ({ values: new Map<string, string>(), files: new Map() })

describe("running a method", () => {
    it("does not mind the case of its name, and puts what is missing in the note", async () => {
        const subject = await build()

        expect((await subject.runMethod("GETME", none, telegramContext())).status).toBe(200)
        const unknown = await subject.runMethod("sendDice", none, telegramContext())

        expect(unknown.json).toEqual({ ok: false, error_code: 404, description: "Not Found" })
        expect(unknown.note).toContain("Simulated: getMe, ")
    })

    it("answers a refusal, and lets a fault of the simulator through", async () => {
        const subject = await build()
        const values = new Map<string, string>()
        jest.spyOn(values, "get").mockImplementation(() => new URL("no address").href)
        const broken = () => ({ ...none(), values })

        expect((await subject.runMethod("getChat", none, telegramContext())).status).toBe(400)
        await expect(subject.runMethod("getChat", broken, telegramContext())).rejects.toThrow("Invalid URL")
    })
})
