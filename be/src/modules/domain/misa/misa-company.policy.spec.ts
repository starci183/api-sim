import { Test } from "@nestjs/testing"
import { MISA_VENDOR } from "./misa-vendor.policy"
import {
    MISA_SUBJECT,
    at,
    misaApp,
    misaProviders,
    misaSimulation,
    sentJson,
} from "@tests/fixtures/builders/misa.builder"

/** MISA AMIS as Nest builds it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: misaProviders() }).compile()
    return misaSimulation(moduleRef, moduleRef.get<typeof MISA_VENDOR>(MISA_SUBJECT))
}

/** The company an answer carries: `Data` is a JSON text. */
const companyOf = (json: unknown): unknown => sentJson(String(at(json, "Data")))

describe("the company information of MISA", () => {
    it("answers the company of the books as a JSON text when no branch is named", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        const answer = await app.post("get_company_info", { branch_id: null })

        expect(answer.json).toMatchObject({ Success: true, ErrorCode: "" })
        expect(typeof at(answer.json, "Data")).toBe("string")
        expect(companyOf(answer.json)).toEqual({
            company_name: at(sim.state, "companyName"),
            company_address: at(sim.state, "objects", 0, "data", "address"),
            company_tax_code: "4161822451",
        })
        await sim.close()
    })

    it("answers the branch a call names, and refuses one the books do not hold", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        const units = await app.post("get_dictionary", { data_type: 6 })
        const branchId = at(units.json, "Data", 0, "organization_unit_id")

        const own = await app.post("get_company_info", { branch_id: branchId })
        const stranger = await app.post("get_company_info", { branch_id: "00000000-0000-4000-8000-000000000000" })

        expect(companyOf(own.json)).toMatchObject({
            company_name: at(units.json, "Data", 0, "organization_unit_name"),
        })
        expect(stranger.json).toMatchObject({ Success: false, ErrorCode: "InvalidParam" })
        await sim.close()
    })

    it("wants a living token, like every call with a token", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        await sim.setMode("expired")
        const answer = await app.post("get_company_info", {})

        expect(answer.status).toBe(401)
        expect(answer.json).toMatchObject({ Success: false, ErrorCode: "ExpiredToken" })
        await sim.close()
    })
})
