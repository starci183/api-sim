import { Test } from "@nestjs/testing"
import { MISA_VENDOR } from "./misa-vendor.policy"
import { MISA_SUBJECT, at, misaApp, misaProviders, misaSimulation } from "@tests/fixtures/builders/misa.builder"

/** MISA AMIS as Nest builds it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: misaProviders() }).compile()
    return misaSimulation(moduleRef, moduleRef.get<typeof MISA_VENDOR>(MISA_SUBJECT))
}

const page = (data_type: number, extra: object = {}) => ({ data_type, skip: 0, take: 100, ...extra })

describe("MISA lists of debts and stock", () => {
    it("parts what is owed to the shop from what it owes", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        const receivable = await app.post("get_list_acc_obj_debt", page(0))
        const payable = await app.post("get_list_acc_obj_debt", page(1))
        const past = await app.post("get_list_acc_obj_debt", page(0, { skip: 1 }))
        const tooMany = await app.post("get_list_acc_obj_debt", page(0, { take: 101 }))

        expect(at(receivable.json, "Data", 0)).toMatchObject({ account_object_code: "KH0001", debt_amount: 495_000 })
        expect(at(payable.json, "Data", 0)).toMatchObject({ account_object_code: "NCC0001", debt_amount: 1_200_000 })
        expect(at(past.json, "Data")).toEqual([])
        expect(tooMany.json).toMatchObject({ ErrorCode: "InvalidParam" })
        await sim.close()
    })

    it("lists the stock of a warehouse, and no removed line", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        const all = await app.post("get_list_inventory_balance", page(0))
        const none = await app.post("get_list_inventory_balance", page(0, { stock_id: "elsewhere" }))
        const removed = await app.post("get_list_inventory_balance_delete", page(0))

        expect(at(all.json, "Data")).toHaveLength(2)
        expect(at(all.json, "Data", 0)).toMatchObject({ inventory_item_code: "LY01", stock_code: "KHO" })
        expect(at(none.json, "Data")).toEqual([])
        expect(at(removed.json, "Data")).toEqual([])
        await sim.close()
    })
})
