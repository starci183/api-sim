import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { TRIP_VENDOR } from "./trip-vendor.policy"

const SUBJECT: unique symbol = Symbol("trip.route.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRIP_VENDOR }, ...simulationProviders(TRIP_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRIP_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the Trip.com caller", () => {
    it("is refused without the hashed password, with the code of the API called", async () => {
        const sim = await build()
        const headers = { code: sim.settings.values.partnerCode ?? "", authorization: "wrong" }

        const chat = await sim.call("POST", "/static/im/v2/createImChatGroup", { headers, json: {} })
        const order = await sim.call("POST", "/order/v2/json/bookingAuditNotify", { headers, json: {} })

        expect(chat.json).toMatchObject({ status: "Failed", code: "BM000018" })
        expect(order.json).toMatchObject({ status: "Failed", code: "CB0001" })
        await sim.close()
    })
})
