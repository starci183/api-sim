import { Test } from "@nestjs/testing"
import { matchRoute } from "./route-match.policy"
import type { SimulationRoute } from "@modules/platform/simulation-vendor"

const ROUTE_MATCH_POLICY: unique symbol = Symbol("simulation.route-match.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly matchRoute: typeof matchRoute
}

const route = (method: SimulationRoute<unknown>["method"], pattern: string): SimulationRoute<unknown> => ({
    method,
    pattern,
    access: "open",
    handle: () => ({ status: 200 }),
})

describe("matchRoute", () => {
    let subject: Subject

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: ROUTE_MATCH_POLICY, useValue: { matchRoute } }],
        }).compile()
        subject = moduleRef.get<Subject>(ROUTE_MATCH_POLICY)
    })

    it("binds decoded params and matches the method", () => {
        const routes = [route("GET", "/v4/sheets/:id/values/:range")]

        expect(subject.matchRoute(routes, "GET", "/v4/sheets/a%20b/values/S1!A1:B2")?.params).toEqual({
            id: "a b",
            range: "S1!A1:B2",
        })
        expect(subject.matchRoute(routes, "POST", "/v4/sheets/a/values/b")).toBeNull()
        expect(subject.matchRoute(routes, "GET", "/v4/sheets/a/values")).toBeNull()
    })

    it("takes a literal suffix after a param, and the first route wins", () => {
        const append = route("POST", "/values/:range:append")
        const plain = route("POST", "/values/:range")

        expect(subject.matchRoute([append, plain], "POST", "/values/A1:B2:append")).toEqual({
            route: append,
            params: { range: "A1:B2" },
        })
        expect(subject.matchRoute([append, plain], "POST", "/values/A1:B2")?.route).toBe(plain)
    })

    it("gives the rest to a star part and ignores a trailing slash", () => {
        expect(subject.matchRoute([route("GET", "/files/*rest")], "GET", "/files/a/b%2Fc")?.params).toEqual({
            rest: "a/b/c",
        })
        expect(subject.matchRoute([route("GET", "/v2/auth/authorize/")], "GET", "/v2/auth/authorize")?.params).toEqual(
            {},
        )
    })
})
