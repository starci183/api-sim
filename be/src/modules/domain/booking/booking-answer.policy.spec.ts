import { mock } from "@starci/jest-preset"
import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import { Test } from "@nestjs/testing"
import { bookingData, bookingExpired, bookingNotFound, bookingServerError, bookingXml } from "./booking-answer.policy"

const SUBJECT: unique symbol = Symbol("booking-answer.policy")

const subject = { bookingData, bookingExpired, bookingNotFound, bookingServerError, bookingXml }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

describe("the answers of Booking.com", () => {
    it("wraps data in the envelope of the JSON APIs", async () => {
        const { bookingData: data, bookingExpired: expired } = await build()
        const answer = data(new Date(5), { a: 1 }, { next_page: "n" })

        expect(answer.json).toEqual({
            meta: { ruid: "SIMRUID5", next_page: "n" },
            errors: [],
            warnings: [],
            data: { a: 1 },
        })
        expect(expired().status).toBe(401)
    })

    it("refuses in XML on the supply paths and in JSON elsewhere", async () => {
        const { bookingNotFound: missing, bookingServerError: failed, bookingXml: write } = await build()

        expect(String(missing(mock<SimulationRequest>({ path: "/hotels/ota/x" })).body)).toContain("<Errors>")
        expect(missing(mock<SimulationRequest>({ path: "/messaging/x" })).json).toMatchObject({
            errors: [{ message: "Not found" }],
        })
        expect(failed(mock<SimulationRequest>({ path: "/hotels/xml/reservations" })).status).toBe(500)
        expect(String(write("OTA_X", new Date(0), []).body)).toContain('Version="2.001"')
    })
})
