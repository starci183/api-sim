import { Test } from "@nestjs/testing"
import {
    googleEmpty,
    googleError,
    googleForbidden,
    googleNotFound,
    googleOauthError,
    googleOk,
    googleServerError,
    googleUnauthorized,
} from "./google-answer.policy"

const SUBJECT: unique symbol = Symbol("google.answer.policy")

/** The functions under test. */
interface Subject {
    readonly googleEmpty: typeof googleEmpty
    readonly googleError: typeof googleError
    readonly googleForbidden: typeof googleForbidden
    readonly googleNotFound: typeof googleNotFound
    readonly googleOauthError: typeof googleOauthError
    readonly googleOk: typeof googleOk
    readonly googleServerError: typeof googleServerError
    readonly googleUnauthorized: typeof googleUnauthorized
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            {
                provide: SUBJECT,
                useValue: {
                    googleEmpty,
                    googleError,
                    googleForbidden,
                    googleNotFound,
                    googleOauthError,
                    googleOk,
                    googleServerError,
                    googleUnauthorized,
                },
            },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Google answers", () => {
    it("shapes an API error with the status name the client libraries read", async () => {
        const subject = await build()
        expect(subject.googleError(409, "duplicate", "Taken.")).toEqual({
            status: 409,
            json: {
                error: {
                    code: 409,
                    message: "Taken.",
                    errors: [{ message: "Taken.", domain: "global", reason: "duplicate" }],
                    status: "ALREADY_EXISTS",
                },
            },
        })
        expect(subject.googleError(418, "other", "x").json).toMatchObject({ error: { status: "UNKNOWN" } })
    })

    it("shapes the OAuth error flat, 400 unless said otherwise", async () => {
        const subject = await build()
        expect(subject.googleOauthError("invalid_grant", "Bad Request")).toEqual({
            status: 400,
            json: { error: "invalid_grant", error_description: "Bad Request" },
        })
        expect(subject.googleOauthError("invalid_client", "Unauthorized", 401).status).toBe(401)
    })

    it("tells a bad token from a missing scope in the status and the challenge header", async () => {
        const subject = await build()
        const unauthorized = subject.googleUnauthorized()
        const forbidden = subject.googleForbidden()
        expect([unauthorized.status, unauthorized.headers?.["www-authenticate"]]).toEqual([
            401,
            'Bearer realm="https://accounts.google.com/", error="invalid_token"',
        ])
        expect([forbidden.status, forbidden.headers?.["www-authenticate"]]).toEqual([
            403,
            'Bearer realm="https://accounts.google.com/", error="insufficient_scope"',
        ])
        expect(forbidden.json).toMatchObject({ error: { errors: [{ reason: "insufficientPermissions" }] } })
    })

    it("answers success, no content, not found and a server error", async () => {
        const subject = await build()
        expect(subject.googleOk({ a: 1 })).toEqual({ status: 200, json: { a: 1 } })
        expect(subject.googleEmpty()).toEqual({ status: 204 })
        expect(subject.googleNotFound().json).toMatchObject({ error: { code: 404, status: "NOT_FOUND" } })
        expect(subject.googleServerError().json).toMatchObject({ error: { code: 500, status: "INTERNAL" } })
    })
})
