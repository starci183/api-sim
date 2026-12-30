import { Test } from "@nestjs/testing"
import { agodaDetailRequest, agodaSignIn, askAgodaXml } from "@tests/fixtures/builders/agoda.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.booking-xml.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => AGODA_VENDOR }, ...simulationProviders(AGODA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof AGODA_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("a booking of Agoda as XML", () => {
    it("shows a cancelled booking with a zero price and a cancellation line", async () => {
        const sim = await build()
        const headers = await agodaSignIn(sim)
        await sim.act("cancel", { bookingId: "800900100" })

        const detail = await askAgodaXml(sim, headers, agodaDetailRequest("800900100"))

        expect(detail.text).toContain('status="CancelBooking"')
        expect(detail.text).toContain('currency="USD" sell_inclusive_amt="0.0"')
        expect(detail.text).toContain('type="Cancellation"')
        await sim.close()
    })

    it("pushes a hint in XML, without a token, when an address is set", async () => {
        const sim = await build()
        await sim.configure({ bookingHintUrl: `${sim.webhookUrl}/hint` })
        sim.reply(200, "<result><success/></result>")

        await sim.act("book", { profileId: "p-an" })

        const [hint] = sim.received
        expect([hint?.path, hint?.headers["content-type"]]).toEqual(["/webhook/hint", "text/xml"])
        expect(hint?.headers.authorization).toBeUndefined()
        expect(hint?.body).toContain('<property id="5550001">')
        expect(hint?.body).toContain('booking_id="800900101"')
        await sim.close()
    })

    it("sends a hint again when the app answers with errors, three times at most", async () => {
        const sim = await build()
        await sim.configure({ bookingHintUrl: `${sim.webhookUrl}/hint` })
        sim.reply(200, '<result><errors><error code="9001"/></errors></result>')

        await sim.act("cancel", { bookingId: "800900100" })
        for (const _ of [1, 2, 3, 4]) await sim.forward(15_000)

        expect(sim.received).toHaveLength(4)
        await sim.close()
    })

    it("sends no hint while no address is set", async () => {
        const sim = await build()

        const booked = await sim.act("book", { profileId: "p-an" })

        expect([booked.deliveryIds, sim.received]).toEqual([[], []])
        await sim.close()
    })
})
