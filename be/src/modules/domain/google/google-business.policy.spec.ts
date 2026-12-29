import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext, SimulationRequest } from "@modules/platform/simulation-vendor"
import { googleGrant, googleToken } from "@tests/fixtures/builders/google.builder"
import type { GoogleState } from "./google.contracts"
import { googleOk } from "./google-answer.policy"
import { businessRoute, GOOGLE_BUSINESS_QUOTA, isBusinessPath, pageSizeOf } from "./google-business.policy"
import { googleSeed } from "./google-seed.policy"

const SUBJECT: unique symbol = Symbol("google.business.policy")

/** The functions under test. */
interface Subject {
    readonly businessRoute: typeof businessRoute
    readonly isBusinessPath: typeof isBusinessPath
    readonly pageSizeOf: typeof pageSizeOf
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { businessRoute, isBusinessPath, pageSizeOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const AN = { id: "p-an", name: "Nguyen Thi An", email: "an@example.test", phone: "84900000001", color: "teal" }

/** An signed in at 03:00:00 with the scope `s-read`. */
const contextOf = () => {
    const state = googleSeed(new Date("2026-01-15T03:00:00.000Z"))
    state.grants.push(googleGrant({ scopes: ["s-read"] }))
    state.tokens.push(googleToken())
    const context = mock<SimulationContext<GoogleState>>({ state, profiles: [AN] })
    context.now.mockReturnValue(new Date("2026-01-15T03:00:00.000Z"))
    return context
}

const requestOf = () => mock<SimulationRequest>({ headers: { authorization: "Bearer ya29.an" } })

describe("the calls a minute of a Business Profile API", () => {
    it("answers 429 past the quota, for that API only, until the next minute", async () => {
        const subject = await build()
        const context = contextOf()
        const routeOf = (service: string) =>
            subject.businessRoute({ quotaOf: service, method: "GET", pattern: "/x", scopes: ["s-read"] }, () =>
                googleOk({}),
            )
        const call = async (service: string) => (await routeOf(service).handle(requestOf(), context)).status
        const minute = Math.floor(Date.parse("2026-01-15T03:00:00.000Z") / 60_000)
        context.state.quotas = [{ service: "one", minute, calls: GOOGLE_BUSINESS_QUOTA - 1 }]

        const last = await call("one")
        const over = await routeOf("one").handle(requestOf(), context)
        const other = await call("two")
        context.now.mockReturnValue(new Date("2026-01-15T03:01:00.000Z"))
        const next = await call("one")

        expect([last, over.status, other, next]).toEqual([200, 429, 200, 200])
        expect(over.json).toEqual({ error: { code: 429, message: "Too Many Requests", status: "RESOURCE_EXHAUSTED" } })
        expect(context.state.quotas).toEqual([
            { service: "two", minute, calls: 1 },
            { service: "one", minute: minute + 1, calls: 1 },
        ])
    })
})

describe("the paths of the Business Profile APIs", () => {
    it.each([
        ["/v1/accounts", true],
        ["/v1/locations/1", true],
        ["/v4/accounts/1/locations:batchGetReviews", true],
        ["/v1/userinfo", false],
        ["/v4/spreadsheets/1", false],
    ])("tells %s: %j", async (path, isBusiness) => {
        const subject = await build()

        expect(subject.isBusinessPath(path)).toBe(isBusiness)
    })
})

describe("the size of a page", () => {
    it.each([
        [null, 10],
        ["0", 10],
        ["7", 7],
        ["500", 100],
        ["-1", null],
        ["ten", null],
        ["", null],
    ])("reads %j as %j", async (asked, size) => {
        const subject = await build()

        expect(subject.pageSizeOf(asked, { usual: 10, most: 100 })).toBe(size)
    })
})
