import { Test } from "@nestjs/testing"
import { MISA_VENDOR } from "./misa-vendor.policy"
import { createHmac } from "node:crypto"
import {
    MISA_SUBJECT,
    at,
    MISA_WAIT_MS,
    misaApp,
    misaSale,
    misaProviders,
    misaSimulation,
    sentJson,
} from "@tests/fixtures/builders/misa.builder"
import { misaSignature } from "./misa-callback.policy"

/** MISA AMIS as Nest builds it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: misaProviders() }).compile()
    return misaSimulation(moduleRef, moduleRef.get<typeof MISA_VENDOR>(MISA_SUBJECT))
}

const SAVE = { org_company_code: "demoshop", voucher: [misaSale("r-1")] }

describe("the MISA callback", () => {
    it("signs the data string with the ClientID", () => {
        const data = '[{"org_refid":"r-1"}]'

        const signature = misaSignature(data, "client-1")

        expect(signature).toBe(createHmac("sha256", "client-1").update(data).digest("hex"))
        expect(signature).toMatch(/^[0-9a-f]{64}$/)
    })

    it("sends the documented body, its signature matching the data as received", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        sim.reply(200, '{"Success": true, "ErrorMessage": ""}')

        await app.post("save", SAVE)
        await sim.forward(MISA_WAIT_MS)
        const body: unknown = sentJson(sim.received[0]?.body)

        expect(body).toMatchObject({ success: true, app_id: app.clientId, data_type: 1, org_company_code: "demoshop" })
        expect(at(body, "signature")).toBe(misaSignature(String(at(body, "data")), app.clientId))
        expect(sentJson(String(at(body, "data")))).toEqual([
            expect.objectContaining({ org_refid: "r-1", success: true, voucher_type: 13 }),
        ])
        expect((await sim.view()).deliveries[0]?.state).toBe("delivered")
        await sim.close()
    })

    it("fails the delivery, without a retry, when the app does not answer Success", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        sim.reply(200, '{"Success": false, "ErrorCode": "InvalidParam"}')

        await app.post("save", SAVE)
        await sim.forward(MISA_WAIT_MS)
        const [delivery] = (await sim.view()).deliveries

        expect(delivery?.state).toBe("failed")
        expect(delivery?.attempts).toHaveLength(1)
        await sim.close()
    })

    it("reports a failed processing, and keeps a lost callback for the history call", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        sim.reply(200, '{"Success": true}')

        await sim.act("next-processing", { outcome: "fail" })
        await app.post("save", SAVE)
        await sim.forward(MISA_WAIT_MS)
        await sim.act("next-processing", { outcome: "lose-callback" })
        await app.post("save", { ...SAVE, voucher: [misaSale("r-2")] })
        await sim.forward(MISA_WAIT_MS)
        const history = await app.post("get_call_back_detail_error", {
            from_date: "2026-01-01T00:00:00",
            to_date: "2026-12-31",
        })

        expect(sim.received).toHaveLength(1)
        expect(sentJson(sim.received[0]?.body)).toMatchObject({ success: false, error_code: "Exception" })
        expect(at(history.json, "Data")).toHaveLength(1)
        expect(String(at(history.json, "Data", 0, "data"))).toContain("r-2")
        await sim.close()
    })
})
