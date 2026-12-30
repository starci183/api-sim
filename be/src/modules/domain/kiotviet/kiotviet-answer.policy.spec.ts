import { Test } from "@nestjs/testing"
import { kiotvietDeleted, kiotvietError, kiotvietMissing, kiotvietUnauthorized } from "./kiotviet-answer.policy"
import { kiotvietWords } from "./kiotviet-words.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.answer.policy")

/** The answers. */
interface Subject {
    readonly kiotvietDeleted: typeof kiotvietDeleted
    readonly kiotvietError: typeof kiotvietError
    readonly kiotvietMissing: typeof kiotvietMissing
    readonly kiotvietUnauthorized: typeof kiotvietUnauthorized
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useValue: { kiotvietDeleted, kiotvietError, kiotvietMissing, kiotvietUnauthorized } },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the answers of the API", () => {
    it("puts an error in the vendor's envelope", async () => {
        const { kiotvietError, kiotvietMissing, kiotvietUnauthorized } = await build()

        expect(kiotvietError(400, "Wrong")).toEqual({
            status: 400,
            json: { responseStatus: { errorCode: "ValidationException", message: "Wrong", errors: [] } },
        })
        expect([kiotvietMissing("The order").status, kiotvietUnauthorized().status]).toEqual([404, 401])
    })

    it("says the store's sentence after a deletion", async () => {
        const { kiotvietDeleted } = await build()

        expect(kiotvietDeleted("message.deleted")).toEqual({
            status: 200,
            json: { message: kiotvietWords("message.deleted") },
        })
    })
})
