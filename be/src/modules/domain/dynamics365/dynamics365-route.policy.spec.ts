import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { DYNAMICS365_VENDOR } from "./dynamics365-vendor.policy"
import { DYNAMICS_DATA_ROUTES } from "./dynamics365-route.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.route.policy")

/** What the testing module hands out. */
interface Subject {
    readonly DYNAMICS_DATA_ROUTES: typeof DYNAMICS_DATA_ROUTES
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ DYNAMICS_DATA_ROUTES }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

afterEach(stopSimulations)

describe("the routes of the Web API", () => {
    it("answers 501 for a set it does not hold and 401 without a token", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: simulationProviders(DYNAMICS365_VENDOR),
        }).compile()
        const sim = await createSimulationHarness(moduleRef, DYNAMICS365_VENDOR)
        const token = await sim.call("POST", `/${sim.settings.values.tenantId ?? ""}/oauth2/v2.0/token`, {
            form: {
                grant_type: "client_credentials",
                client_id: sim.settings.values.clientId ?? "",
                client_secret: sim.settings.values.clientSecret ?? "",
                scope: "https://demo.crm.dynamics.com/.default",
            },
        })
        const bearer: unknown = Reflect.get(Object(token.json), "access_token")
        const headers = { authorization: `Bearer ${String(bearer)}` }

        const other = await sim.call("GET", "/api/data/v9.2/invoices", { headers })
        const anonymous = await sim.call("GET", "/api/data/v9.2/accounts")

        expect([other.status, anonymous.status]).toEqual([501, 401])
        await sim.close()
    })

    it("is there to serve the calls", async () => {
        const subject = await build()

        expect(Object.values(subject).filter((value) => value === undefined)).toEqual([])
    })
})
