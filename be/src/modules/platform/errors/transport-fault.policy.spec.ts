import { BadGatewayException, NotFoundException } from "@nestjs/common"
import { Test } from "@nestjs/testing"
import { ErrorsErrorCode } from "./errors/errors.error"
import { transportFault } from "./transport-fault.policy"

const SUBJECT: unique symbol = Symbol("transport.fault.policy")

/** The function under test. */
interface Subject {
    readonly transportFault: typeof transportFault
}

/** The function of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { transportFault } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

/** An error of the body parser, which marks what the caller may read. */
const parserError = (fields: Readonly<Record<string, unknown>>) =>
    Object.assign(new SyntaxError("refused"), { expose: true, ...fields })

describe("a request the framework refused", () => {
    it("says that no door stands at an unknown address", async () => {
        const subject = await build()
        expect(subject.transportFault(new NotFoundException())).toEqual({
            code: ErrorsErrorCode.DoorMissing,
            kind: "not-found",
            status: 404,
            params: {},
        })
    })

    it("says that a broken body, address or content type cannot be read", async () => {
        const subject = await build()
        const unreadable = { code: ErrorsErrorCode.RequestUnreadable, kind: "invalid", status: 400, params: {} }
        expect(subject.transportFault(parserError({ status: 400 }))).toEqual(unreadable)
        expect(subject.transportFault(parserError({ status: 415 }))).toEqual(unreadable)
        expect(subject.transportFault(Object.assign(new URIError("%zz"), { status: 400 }))).toEqual(unreadable)
    })

    it("names the limit of a body that is too large when the parser gives it", async () => {
        const subject = await build()
        const tooLarge = { code: ErrorsErrorCode.BodyTooLarge, kind: "invalid", status: 413 }
        expect(subject.transportFault(parserError({ status: 413, limit: 9 }))).toEqual({
            ...tooLarge,
            params: { limit: 9 },
        })
        expect(subject.transportFault(parserError({ status: 413 }))).toEqual({ ...tooLarge, params: {} })
    })

    it("leaves every other failure alone, above all the answer of a server the app called", async () => {
        const subject = await build()
        expect(subject.transportFault(Object.assign(new Error("upstream"), { status: 404 }))).toBeNull()
        expect(subject.transportFault(parserError({ status: "400" }))).toBeNull()
        expect(subject.transportFault(new BadGatewayException())).toBeNull()
        expect(subject.transportFault("boom")).toBeNull()
    })
})
