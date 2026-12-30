import { Test } from "@nestjs/testing"
import {
    askExpedia,
    EXPEDIA_GRAPHQL,
    EXPEDIA_RESERVATION,
    expediaBearer,
    memberOf,
} from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { EXPEDIA_GRAPHQL_PATH, EXPEDIA_GRAPHQL_ROUTE } from "./expedia-graphql.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.graphql.policy")

const LIST = `query ($id: String!, $filter: ReservationFilterInput, $size: Int!, $after: String) {
    property(id: $id) {
        reservations(filter: $filter, pageSize: $size, after: $after) {
            totalCount
            pageInfo { hasNextPage endCursor }
            edges { node { id status primaryGuest { firstName } payment { instrument { type } } } }
        }
    }
}`

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("the Lodging Supply GraphQL API", () => {
    it("is one POST route behind a token", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => EXPEDIA_GRAPHQL_ROUTE }],
        }).compile()

        const route = moduleRef.get<typeof EXPEDIA_GRAPHQL_ROUTE>(SUBJECT)

        expect([route.method, route.pattern, route.access]).toEqual(["POST", EXPEDIA_GRAPHQL_PATH, "token"])
    })

    it("pages the reservations of the property with a cursor", async () => {
        const sim = await build()

        const first = await askExpedia(sim, LIST, { id: "12345678", size: 4 })
        const connection = ["data", "property", "reservations"]
        const cursor = memberOf(first.json, ...connection, "pageInfo", "endCursor")
        const next = await askExpedia(sim, LIST, { id: "12345678", size: 4, after: cursor })

        expect(first.headers["transaction-id"]).toHaveLength(32)
        expect(memberOf(first.json, ...connection, "totalCount")).toBe(6)
        expect(memberOf(first.json, ...connection, "pageInfo", "hasNextPage")).toBe(true)
        expect(memberOf(next.json, ...connection, "pageInfo", "hasNextPage")).toBe(false)
    })

    it("answers one reservation by its id and keeps to the filter", async () => {
        const sim = await build()

        const one = await askExpedia(sim, `{ reservation(id: "${EXPEDIA_RESERVATION}") { id businessModel } }`)
        const filtered = await askExpedia(sim, LIST, {
            id: "12345678",
            size: 25,
            filter: { reservationIds: [{ id: EXPEDIA_RESERVATION, idSource: "EXPEDIA" }] },
        })

        expect(memberOf(one.json, "data", "reservation", "businessModel")).toBe("EXPEDIA_COLLECT")
        expect(memberOf(filtered.json, "data", "property", "reservations", "totalCount")).toBe(1)
    })

    it("refuses the partner's own property id the documented way", async () => {
        const sim = await build()

        const answer = await askExpedia(sim, '{ property(id: "12345678", idSource: SUPPLIER) { id } }')

        expect(answer.status).toBe(200)
        expect(memberOf(answer.json, "errors", 0, "extensions", "code")).toBe("BAD_USER_INPUT")
    })

    it("tells a syntax error from a query the schema refuses", async () => {
        const sim = await build()

        const broken = await askExpedia(sim, "{ property(")
        const unknown = await askExpedia(sim, "{ rates { id } }")

        expect([broken.status, memberOf(broken.json, "errors", 0, "extensions", "code")]).toEqual([
            400,
            "GRAPHQL_PARSE_FAILED",
        ])
        expect([unknown.status, memberOf(unknown.json, "errors", 0, "extensions", "code")]).toEqual([
            200,
            "GRAPHQL_VALIDATION_FAILED",
        ])
    })

    it("answers 401 without a body to a call without a token", async () => {
        const sim = await build()

        const answer = await sim.call("POST", EXPEDIA_GRAPHQL, { json: { query: "{ notificationProfile }" } })
        const noQuery = await sim.call("POST", EXPEDIA_GRAPHQL, { headers: await expediaBearer(sim), json: {} })

        expect([answer.status, answer.text, noQuery.status]).toEqual([401, "", 400])
    })
})
