import { Test } from "@nestjs/testing"
import { MISA_VENDOR } from "./misa-vendor.policy"
import {
    MISA_SUBJECT,
    at,
    MISA_WAIT_MS,
    misaApp,
    misaSale,
    misaProviders,
    misaSimulation,
} from "@tests/fixtures/builders/misa.builder"

/** MISA AMIS as Nest builds it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: misaProviders() }).compile()
    return misaSimulation(moduleRef, moduleRef.get<typeof MISA_VENDOR>(MISA_SUBJECT))
}

const LIST = { org_company_code: "demoshop", data_type: 0, skip: 0, take: 100 }

const books = async (app: Awaited<ReturnType<typeof misaApp>>) => ({
    debt: at((await app.post("get_list_acc_obj_debt", LIST)).json, "Data", 0, "debt_amount"),
    stock: at((await app.post("get_list_inventory_balance", LIST)).json, "Data", 0, "quantity_balance"),
})

describe("booking a request", () => {
    it("moves the debt and the stock, and unbooking takes both back", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        await app.post("save", { org_company_code: "demoshop", voucher: [misaSale("r-1")] })
        await sim.forward(MISA_WAIT_MS)
        const before = await books(app)

        const { result } = await sim.act("book", { orgRefid: "r-1" })
        const made = structuredClone(result)
        const booked = await books(app)
        await sim.act("unbook", { orgRefid: "r-1" })
        const back = await books(app)

        expect(made).toMatchObject({ status: 1, refNoFinance: "BH00031" })
        expect(before).toEqual({ debt: 495_000, stock: 40 })
        expect(booked).toEqual({ debt: 990_000, stock: 37 })
        expect(back).toEqual(before)
        await sim.close()
    })

    it("lets money received lower what is owed", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        const receipt = {
            voucher_type: 5,
            reftype: 1010,
            org_refid: "c-1",
            org_refno: "PT-1",
            branch_id: "b",
            refdate: "2026-01-15",
            posted_date: "2026-01-15",
            account_object_code: "KH0001",
            detail: [{ amount: 95_000 }],
        }
        await app.post("save", { org_company_code: "demoshop", voucher: [receipt] })
        await sim.forward(MISA_WAIT_MS)

        await sim.act("book", { orgRefid: "c-1" })

        expect((await books(app)).debt).toBe(400_000)
        await sim.close()
    })
})
