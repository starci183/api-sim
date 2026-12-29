import { Test } from "@nestjs/testing"
import { TELEGRAM_ROUTES } from "./telegram-route.policy"

const SUBJECT: unique symbol = Symbol("telegram.route.policy")

/** What is under test. */
interface Subject {
    readonly TELEGRAM_ROUTES: typeof TELEGRAM_ROUTES
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ TELEGRAM_ROUTES }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the routes of the Bot API", () => {
    it("ask for the token everywhere but at the files of the screens, which come first", async () => {
        const { TELEGRAM_ROUTES: routes } = await build()

        expect(routes.map(({ method, pattern, access }) => [method, pattern, access])).toEqual([
            ["GET", "/files/:fileId", "open"],
            ["GET", "/file/:bot/*path", "token"],
            ["GET", "/:bot/:method", "token"],
            ["POST", "/:bot/:method", "token"],
        ])
    })
})
