import { Test } from "@nestjs/testing"
import { agodaExpired, agodaNotFound, agodaServerError, uuidOf } from "./agoda-answer.policy"

const SUBJECT: unique symbol = Symbol("agoda.answer.policy")

type Subject = {
    readonly agodaExpired: typeof agodaExpired
    readonly agodaNotFound: typeof agodaNotFound
    readonly agodaServerError: typeof agodaServerError
    readonly uuidOf: typeof uuidOf
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { agodaExpired, agodaNotFound, agodaServerError, uuidOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const requestTo = (path: string): Parameters<typeof agodaNotFound>[0] => ({
    method: "GET",
    path,
    params: {},
    query: new URLSearchParams(),
    headers: {},
    rawBody: Buffer.alloc(0),
})

describe("the refusals of Agoda", () => {
    it("answers the messaging side in its envelope and the other side in its own", async () => {
        const subject = await build()
        const messaging = requestTo("/api/v1/messaging/x")
        const xml = requestTo("/api")

        expect(subject.agodaNotFound(messaging).json).toMatchObject({ errors: [{ code: "RESOURCE_NOT_FOUND" }] })
        expect(subject.agodaServerError(messaging).json).toMatchObject({ errors: [{ code: "INTERNAL_ERROR" }] })
        expect([subject.agodaExpired(messaging).status, subject.agodaExpired(xml).status]).toEqual([401, 403])
        expect(subject.agodaNotFound(xml).body).toBe("Not Found")
        expect(subject.agodaServerError(xml).json).toMatchObject({ error: "server_error" })
    })

    it("shapes thirty-two hex characters as a UUID", async () => {
        const subject = await build()

        expect(subject.uuidOf("0123456789abcdef0123456789abcdef")).toBe("01234567-89ab-4def-8123-456789abcdef")
    })
})
