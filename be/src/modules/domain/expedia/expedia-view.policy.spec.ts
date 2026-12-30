import { Test } from "@nestjs/testing"
import { askExpedia, memberOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { reservationView } from "./expedia-view.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.view.policy")

const subject = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => reservationView }],
    }).compile()
    return moduleRef.get<typeof reservationView>(SUBJECT)
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("the reservation as the schema shows it", () => {
    it("shows the money of an Expedia Collect and of a Hotel Collect stay", async () => {
        await subject()
        const sim = await build()
        const query = (id: string) =>
            `{ reservation(id: "${id}") { amounts { summary { type } } payment { instrument {
                paymentInstrumentDetails { ... on GuestCreditCardDetails { status } } } } } }`

        const expedia = await askExpedia(sim, query("2187114000"))
        const hotel = await askExpedia(sim, query("2187114005"))

        const summary = ["data", "reservation", "amounts", "summary", 2, "type"]
        expect([memberOf(expedia.json, ...summary), memberOf(hotel.json, ...summary)]).toEqual([
            "COMMISSION_TOTAL",
            "GUEST_PAYMENT",
        ])
        const card = ["data", "reservation", "payment", "instrument", "paymentInstrumentDetails", "status"]
        expect(memberOf(hotel.json, ...card)).toBe("VALID")
    })

    it("says which changes after check-in are open", async () => {
        const sim = await build()
        const query = (id: string) => `{ reservation(id: "${id}") { reconciliationEligibility { validScenarios } } }`

        const coming = await askExpedia(sim, query("2187114000"))
        const past = await askExpedia(sim, query("2187114001"))

        const valid = ["data", "reservation", "reconciliationEligibility", "validScenarios"]
        expect(memberOf(coming.json, ...valid)).toEqual([])
        expect(memberOf(past.json, ...valid)).toEqual(["NO_SHOW", "MODIFY_DATES_AMOUNTS", "REFUND"])
    })
})
