import { Test } from "@nestjs/testing"
import { MISA_SUBJECT, at, misaApp, misaProviders, misaSimulation } from "@tests/fixtures/builders/misa.builder"
import { MISA_VENDOR } from "./misa-vendor.policy"

/** MISA AMIS as Nest builds it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: misaProviders() }).compile()
    return misaSimulation(moduleRef, moduleRef.get<typeof MISA_VENDOR>(MISA_SUBJECT))
}

const CUSTOMERS = { data_type: 1 }

describe("two shops at MISA AMIS", () => {
    it("keeps the books of each app apart, and refuses the other shop's token", async () => {
        const sim = await build()
        const other = await sim.openShop({ name: "Second" })
        const [one, two] = [await misaApp(sim), await misaApp(other)]

        await sim.act("add-customer", { name: "New customer" })
        const first = await one.post("get_dictionary", CUSTOMERS)
        const second = await two.post("get_dictionary", CUSTOMERS)
        const foreign = await sim.call("POST", "/apis/amiskt/v1/get_dictionary", {
            headers: { ...two.headers, "x-misa-accesstoken": one.headers["x-misa-accesstoken"] ?? "" },
            json: CUSTOMERS,
        })

        expect(two.clientId).not.toBe(one.clientId)
        expect(at(first.json, "Data")).toHaveLength(4)
        expect(at(second.json, "Data")).toHaveLength(0)
        expect(foreign.json).toMatchObject({ ErrorCode: "InvalidAccessToken" })
        await sim.close()
    })

    it("stands for the real host of the developer portal", () => {
        expect(MISA_VENDOR.realHosts).toEqual(["developer.misa.vn"])
    })
})
