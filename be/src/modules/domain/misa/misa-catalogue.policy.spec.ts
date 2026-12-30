import { Test } from "@nestjs/testing"
import { MISA_VENDOR } from "./misa-vendor.policy"
import { MISA_MESSAGES } from "./messages/misa.messages"
import {
    MISA_SUBJECT,
    at,
    MISA_WAIT_MS,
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

const words = (key: string) => MISA_MESSAGES.vi?.[`seed.${key}`]

const listOf = (data_type: number, extra: object = {}) => ({ data_type, skip: 0, take: 100, ...extra })

describe("MISA catalogues", () => {
    it("lists customers, and only what changed after the last sync", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        const all = await app.post("get_dictionary", listOf(1))
        await sim.act("add-customer", { name: "New customer" })
        const fresh = await app.post("get_dictionary", listOf(1, { last_sync_time: "2026-01-15 09:00:00" }))
        const unknown = await app.post("get_dictionary", listOf(99))

        expect(at(all.json, "Data")).toHaveLength(6)
        expect(at(fresh.json, "Data")).toEqual([
            expect.objectContaining({ account_object_name: "New customer", account_object_code: "KH0004" }),
        ])
        expect(unknown.json).toMatchObject({ ErrorCode: "InvalidParam" })
        await sim.close()
    })

    it("lists a removed entry", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        const listed = await app.post("get_dictionary", listOf(2))
        const itemId = at(listed.json, "Data", 0, "inventory_item_id")

        await sim.act("remove-item", { itemId })
        const removed = await app.post("get_dictionary_delete", listOf(2))

        expect(at((await app.post("get_dictionary", listOf(2))).json, "Data")).toHaveLength(2)
        expect(at(removed.json, "Data", 0)).toMatchObject({ id: itemId, type: 2 })
        await sim.close()
    })

    it("saves a written entry after the processing, and calls back with type 7", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        const written = {
            dictionary_type: 3,
            inventory_item_id: "i-1",
            inventory_item_code: "BH01",
            inventory_item_name: "Vase",
        }

        const queued = await app.post("save_dictionary", { org_company_code: "demoshop", dictionary: [written] })
        await sim.forward(MISA_WAIT_MS)
        const listed = await app.post("get_dictionary", listOf(2))
        const refused = await app.post("save_dictionary", {
            org_company_code: "demoshop",
            dictionary: [{ dictionary_type: 99 }],
        })

        expect(queued.json).toMatchObject({ Success: true })
        expect(at(listed.json, "Data")).toHaveLength(4)
        expect(sentJson(sim.received[0]?.body)).toMatchObject({ data_type: 7 })
        expect(refused.json).toMatchObject({ ErrorCode: "InvalidParam" })
        await sim.close()
    })
})

describe("MISA books to choose from", () => {
    it("lists the accounts, the bank accounts and the booking channels a hotel books against", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        const accounts = await app.post("get_dictionary", listOf(5))
        const banks = await app.post("get_dictionary", listOf(8))
        const parties = await app.post("get_dictionary", listOf(1))

        expect(at(accounts.json, "Data")).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ account_number: "1121", account_name: words("account.1121") }),
                expect.objectContaining({ account_number: "131" }),
                expect.objectContaining({ account_number: "3331" }),
                expect.objectContaining({ account_number: "5113" }),
                expect.objectContaining({ account_number: "711" }),
            ]),
        )
        expect(at(banks.json, "Data")).toHaveLength(2)
        expect(at(banks.json, "Data", 0)).toMatchObject({
            bank_account_number: "0000000001",
            bank_name: words("bankFirst"),
        })
        expect(at(parties.json, "Data")).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ account_object_code: "KL", is_customer: true }),
                expect.objectContaining({ account_object_code: "KENH01", is_customer: true }),
                expect.objectContaining({ account_object_code: "KENH02", is_customer: true }),
            ]),
        )
        await sim.close()
    })
})
