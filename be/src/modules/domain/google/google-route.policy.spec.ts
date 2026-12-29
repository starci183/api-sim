import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext, SimulationRequest } from "@modules/platform/simulation"
import type { GoogleState } from "./google.contracts"
import { googleSeed } from "./google-seed.policy"
import { googleOk } from "./google-answer.policy"
import { bearerOf, callerOf, googleRoute } from "./google-route.policy"

const SUBJECT: unique symbol = Symbol("google.route.policy")

/** The functions under test. */
interface Subject {
    readonly bearerOf: typeof bearerOf
    readonly callerOf: typeof callerOf
    readonly googleRoute: typeof googleRoute
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { bearerOf, callerOf, googleRoute } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"
const AN = { id: "p-an", name: "Nguyen Thi An", email: "an@example.test", phone: "84900000001", color: "teal" }

const requestOf = (headers: Record<string, string>, query = "") =>
    mock<SimulationRequest>({ headers, query: new URLSearchParams(query) })

const grantOf = (profileId: string) => ({
    id: "grant-1",
    clientId: "app-1",
    profileId,
    scopes: ["s-read"],
    renewalToken: null,
    revoked: false,
})

/** A grant of a person the simulator no longer has. */
const strangerGrant = () => grantOf("p-gone")

/** One grant of An with a token good for an hour. */
const contextOf = () => {
    const state = googleSeed(new Date(NOW))
    state.grants.push(grantOf("p-an"))
    state.tokens.push({ token: "ya29.an", grantId: "grant-1", expiresAt: "2026-01-15T04:00:00.000Z", valid: true })
    const context = mock<SimulationContext<GoogleState>>({ state, profiles: [AN] })
    context.now.mockReturnValue(new Date(NOW))
    return context
}

describe("the Google API callers", () => {
    it("takes the token from a Bearer header first, else from the query", async () => {
        const subject = await build()
        expect(subject.bearerOf(requestOf({ authorization: "Bearer  t1 " }, "access_token=t2"))).toBe("t1")
        expect(subject.bearerOf(requestOf({ authorization: "Basic abc" }, "access_token=t2"))).toBe("t2")
        expect(subject.bearerOf(requestOf({}))).toBe("")
    })

    it("names the person, client and scopes behind a living token", async () => {
        const subject = await build()
        expect(subject.callerOf("ya29.an", contextOf())).toMatchObject({
            profile: AN,
            scopes: ["s-read"],
            clientId: "app-1",
            token: { grantId: "grant-1" },
        })
    })

    it("knows no caller for an unknown, broken, expired, revoked or orphaned token", async () => {
        const subject = await build()
        const spoiled: ReadonlyArray<(context: ReturnType<typeof contextOf>) => void> = [
            (context) => context.state.tokens.splice(0),
            (context) => context.state.tokens.forEach((token) => (token.valid = false)),
            (context) => context.now.mockReturnValue(new Date("2026-01-15T04:00:00.000Z")),
            (context) => context.state.grants.forEach((grant) => (grant.revoked = true)),
            (context) => context.state.grants.splice(0),
            (context) => context.state.grants.splice(0, 1, strangerGrant()),
        ]

        for (const spoil of spoiled) {
            const context = contextOf()
            spoil(context)
            expect(subject.callerOf("ya29.an", context)).toBeNull()
        }
        expect(subject.callerOf("", contextOf())).toBeNull()
    })

    it("answers 401 without a token, 403 without one of the scopes, else does the work", async () => {
        const subject = await build()
        const run = (scopes: ReadonlyArray<string>, authorization: string) => {
            const route = subject.googleRoute("GET", "/probe", scopes, (_request, _context, caller) =>
                googleOk(caller.profile.id),
            )
            return Promise.resolve(route.handle(requestOf({ authorization }), contextOf()))
        }

        await expect(run(["s-read"], "Bearer nope")).resolves.toMatchObject({ status: 401 })
        await expect(run(["s-write"], "Bearer ya29.an")).resolves.toMatchObject({ status: 403 })
        await expect(run(["s-write", "s-read"], "Bearer ya29.an")).resolves.toEqual({ status: 200, json: "p-an" })
    })
})
