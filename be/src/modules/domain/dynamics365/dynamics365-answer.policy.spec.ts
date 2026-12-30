import { Test } from "@nestjs/testing"
import { badRequest, notSimulated, answerOfRefusal, dynamicsUnauthorized, isRefusal } from "./dynamics365-answer.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.answer.policy")

/** What the testing module hands out. */
interface Subject {
    readonly badRequest: typeof badRequest
    readonly notSimulated: typeof notSimulated
    readonly answerOfRefusal: typeof answerOfRefusal
    readonly dynamicsUnauthorized: typeof dynamicsUnauthorized
    readonly isRefusal: typeof isRefusal
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            {
                provide: SUBJECT,
                useValue: { badRequest, notSimulated, answerOfRefusal, dynamicsUnauthorized, isRefusal },
            },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Dynamics 365 error answers", () => {
    it("answers a refusal in the shape of the Web API", async () => {
        const subject = await build()

        expect(subject.answerOfRefusal(subject.badRequest("Wrong."))).toMatchObject({
            status: 400,
            json: { error: { message: "Wrong." } },
        })
    })

    it("says in plain words what the simulator does not do", async () => {
        const subject = await build()
        const refused = subject.notSimulated("$apply")

        expect(subject.isRefusal(refused)).toBe(true)
        expect(subject.answerOfRefusal(refused)).toMatchObject({
            status: 501,
            json: { error: { message: "api-sim does not simulate: $apply." } },
        })
        expect(subject.dynamicsUnauthorized().status).toBe(401)
    })
})
