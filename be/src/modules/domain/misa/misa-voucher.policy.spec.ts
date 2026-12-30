import { Test } from "@nestjs/testing"
import { MISA_MESSAGES } from "./messages/misa.messages"
import { MISA_VENDOR } from "./misa-vendor.policy"
import {
    MISA_SUBJECT,
    at,
    MISA_BASE,
    MISA_WAIT_MS,
    misaApp,
    misaSale,
    misaProviders,
    misaSimulation,
    sentJson,
} from "@tests/fixtures/builders/misa.builder"

/** MISA AMIS as Nest builds it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: misaProviders() }).compile()
    return misaSimulation(moduleRef, moduleRef.get<typeof MISA_VENDOR>(MISA_SUBJECT))
}

const save = (voucher: unknown) => ({ org_company_code: "demoshop", voucher: [voucher] })

const statusOf = async (app: Awaited<ReturnType<typeof misaApp>>, id: string) =>
    at((await app.post("get_voucher_request_status", { org_refid: [id] })).json, "Data", 0)

describe("MISA voucher requests", () => {
    it("queues a voucher, then calls back and lists it as not yet booked", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        const queued = await app.post("save", save(misaSale("r-1")))
        const before = await statusOf(app, "r-1")
        await sim.forward(MISA_WAIT_MS)
        const after = await statusOf(app, "r-1")

        expect(queued.json).toMatchObject({ Success: true, Data: "Request queued" })
        expect(before).toBeUndefined()
        expect(sim.received).toHaveLength(1)
        expect(after).toMatchObject({ status: 0, status_name: MISA_MESSAGES.vi["status.0"], org_refno: "SO-1044" })
        await sim.close()
    })

    it("refuses a voucher with a missing field or too many lines, and changes nothing", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        const incomplete = await app.post("save", save(misaSale("r-1", { total_amount: undefined })))
        const long = await app.post("save", save(misaSale("r-1", { detail: Array.from({ length: 501 }, () => ({})) })))
        await sim.forward(MISA_WAIT_MS)

        expect(incomplete.json).toMatchObject({ ErrorCode: "InvalidParam", ErrorMessage: "Missing: total_amount." })
        expect(long.json).toMatchObject({ ErrorCode: "InvalidParam" })
        expect(sim.received).toHaveLength(0)
        await sim.close()
    })

    it("deletes a request that is not booked, and refuses a booked or unknown one", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        const remove = (id: string) =>
            sim.call("DELETE", `${MISA_BASE}/delete`, {
                headers: app.headers,
                json: { org_company_code: "demoshop", voucher: [{ voucher_type: 13, org_refid: id }] },
            })
        await app.post("save", save(misaSale("r-1")))
        await app.post("save", save(misaSale("r-2")))
        await sim.forward(MISA_WAIT_MS)
        await sim.act("book", { orgRefid: "r-2" })

        const booked = await remove("r-2")
        const again = await app.post("save", save(misaSale("r-2")))
        const unknown = await remove("r-9")
        const removed = await remove("r-1")
        await sim.forward(MISA_WAIT_MS)

        expect(booked.json).toMatchObject({ ErrorCode: "IsCreatedVoucher" })
        expect(again.json).toMatchObject({ ErrorCode: "IsCreatedVoucher" })
        expect(unknown.json).toMatchObject({ ErrorCode: "VoucherNotFound" })
        expect(removed.json).toMatchObject({ Success: true })
        expect(await statusOf(app, "r-1")).toBeUndefined()
        expect(sentJson(sim.received.at(-1)?.body)).toMatchObject({ data_type: 2 })
        await sim.close()
    })

    it("has no call that reads vouchers", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        const listed = await app.post("get_voucher", {})

        expect(listed.status).toBe(404)
        await sim.close()
    })
})
