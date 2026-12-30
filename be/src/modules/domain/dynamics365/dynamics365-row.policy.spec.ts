import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { DYNAMICS365_VENDOR } from "./dynamics365-vendor.policy"
import { getRecord, postRecord, patchRecord, removeRecord } from "./dynamics365-row.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.row.policy")

/** What the testing module hands out. */
interface Subject {
    readonly getRecord: typeof getRecord
    readonly postRecord: typeof postRecord
    readonly patchRecord: typeof patchRecord
    readonly removeRecord: typeof removeRecord
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { getRecord, postRecord, patchRecord, removeRecord } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

afterEach(stopSimulations)

describe("one record", () => {
    it("makes, reads and deletes an account", async () => {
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

        const made = await sim.call("POST", "/api/data/v9.2/accounts", {
            headers: { ...headers, prefer: "return=representation" },
            json: { name: "Oak Works" },
        })
        const id = String(Reflect.get(Object(made.json), "accountid"))
        const gone = await sim.call("DELETE", `/api/data/v9.2/accounts(${id})`, { headers })
        const read = await sim.call("GET", `/api/data/v9.2/accounts(${id})`, { headers })

        expect([made.status, gone.status, read.status]).toEqual([201, 204, 404])
        await sim.close()
    })

    it("is there to serve the calls", async () => {
        const subject = await build()

        expect(Object.values(subject).filter((value) => value === undefined)).toEqual([])
    })
})
