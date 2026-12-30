import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { DYNAMICS365_VENDOR } from "./dynamics365-vendor.policy"
import { listRecords, countRecords } from "./dynamics365-list.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.list.policy")

/** What the testing module hands out. */
interface Subject {
    readonly listRecords: typeof listRecords
    readonly countRecords: typeof countRecords
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { listRecords, countRecords } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

afterEach(stopSimulations)

describe("reading a table", () => {
    it("lists the sample accounts and counts them", async () => {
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

        const list = await sim.call("GET", "/api/data/v9.2/accounts?$select=name", { headers })
        const count = await sim.call("GET", "/api/data/v9.2/accounts/$count", { headers })

        expect([list.status, count.text]).toEqual([200, "2"])
        await sim.close()
    })

    it("is there to serve the calls", async () => {
        const subject = await build()

        expect(Object.values(subject).filter((value) => value === undefined)).toEqual([])
    })
})
