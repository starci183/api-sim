import { Test } from "@nestjs/testing"
import { MisaErrorCode } from "./errors/misa.error"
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

const PAGE = { org_company_code: "demoshop", data_type: 0, skip: 0, take: 100 }

describe("MISA actions", () => {
    it("fails a booking with the reason the accountant gave", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        await app.post("save", { org_company_code: "demoshop", voucher: [misaSale("r-1")] })
        await sim.forward(MISA_WAIT_MS)

        await sim.act("fail-booking", { orgRefid: "r-1", reason: "Wrong account" })
        const status = await app.post("get_voucher_request_status", { org_refid: ["r-1"] })

        expect(at(status.json, "Data", 0)).toMatchObject({ status: 3, error_message: "Wrong account" })
        await sim.close()
    })

    it("adds a bank account the app then reads in MISA's own shape, and only once", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        const account = { number: "0123456789", bankName: "Sample Bank" }

        await sim.act("add-bank-account", account)
        const listed = await app.post("get_dictionary", { data_type: 8, take: 100 })

        expect(at(listed.json, "Data")).toContainEqual(
            expect.objectContaining({
                bank_account_number: "0123456789",
                bank_name: "Sample Bank",
                inactive: false,
            }),
        )
        await expect(sim.act("add-bank-account", account)).rejects.toThrow(MisaErrorCode.InputInvalid)
        await sim.close()
    })

    it("changes customers, items, debts and stock", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        const first = async (type: number, field: string) =>
            at((await app.post("get_dictionary", { data_type: type })).json, "Data", 0, field)
        const customerId = await first(1, "account_object_id")
        const itemId = await first(2, "inventory_item_id")

        await sim.act("edit-customer", { customerId, name: "New name" })
        await sim.act("edit-item", { itemId, name: "New cup", price: 1000 })
        await sim.act("add-item", { name: "Plate", price: 2000 })
        await sim.act("debt", { customerId, amount: -95_000 })
        await sim.act("stock-move", { itemId, quantity: -10 })
        await sim.act("remove-customer", { customerId })

        expect(await first(1, "account_object_name")).not.toBe("New name")
        expect(await first(2, "inventory_item_name")).toBe("New cup")
        expect(at((await app.post("get_list_acc_obj_debt", PAGE)).json, "Data", 0, "debt_amount")).toBe(400_000)
        expect(at((await app.post("get_list_inventory_balance", PAGE)).json, "Data", 0, "quantity_balance")).toBe(30)
        await sim.close()
    })

    it("refuses what does not exist and what is already booked", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        await app.post("save", { org_company_code: "demoshop", voucher: [misaSale("r-1")] })
        await sim.forward(MISA_WAIT_MS)
        await sim.act("book", { orgRefid: "r-1" })

        await expect(sim.act("book", { orgRefid: "nothing" })).rejects.toThrow()
        await expect(sim.act("fail-booking", { orgRefid: "r-1" })).rejects.toThrow()
        await expect(sim.act("remove-item", { itemId: "nothing" })).rejects.toThrow()
        await expect(sim.act("unbook", {})).rejects.toThrow()
        await sim.close()
    })
})
