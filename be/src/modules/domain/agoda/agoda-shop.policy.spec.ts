import { Test } from "@nestjs/testing"
import { agodaSignIn, AGODA_THREADS, memberOf } from "@tests/fixtures/builders/agoda.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.shop.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => AGODA_VENDOR }, ...simulationProviders(AGODA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof AGODA_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("two shops at Agoda", () => {
    it("answers each client with its own property and refuses the other's", async () => {
        const sim = await build()
        const other = await sim.openShop({ name: "Second" })
        const [one, two] = [await agodaSignIn(sim), await agodaSignIn(other)]
        const property = String(Reflect.get(Object(other.state), "propertyId"))
        await other.act("book", { profileId: "p-binh" })

        const own = await other.call("GET", AGODA_THREADS.replace("5550001", property), { headers: two })
        const foreign = await sim.call("GET", AGODA_THREADS, { headers: two })
        const still = await sim.call("GET", AGODA_THREADS, { headers: one })

        expect(memberOf(own.json, "data", "conversations", 0, "conversation_id")).toBe("700100201")
        expect([foreign.status, memberOf(foreign.json, "errors", 0, "code")]).toEqual([403, "PROPERTY_ACCESS_DENIED"])
        expect(memberOf(still.json, "data", "conversations", 0, "conversation_reference")).toBe("800900100")
        await sim.close()
    })
})
