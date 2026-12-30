import { Test } from "@nestjs/testing"
import { MISA_VENDOR } from "./misa-vendor.policy"
import {
    MISA_SUBJECT,
    at,
    MISA_BASE,
    misaApp,
    misaProviders,
    misaSimulation,
} from "@tests/fixtures/builders/misa.builder"

/** MISA AMIS as Nest builds it. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: misaProviders() }).compile()
    return misaSimulation(moduleRef, moduleRef.get<typeof MISA_VENDOR>(MISA_SUBJECT))
}

const DAY_MS = 24 * 60 * 60 * 1000
const INVENTORY = { data_type: 2, skip: 0, take: 10 }

describe("the MISA token", () => {
    it("is bought with the ClientID and the access code, and lasts a day", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        const fresh = await app.post("get_dictionary", INVENTORY)
        await sim.forward(DAY_MS)
        const old = await app.post("get_dictionary", INVENTORY)

        expect(fresh.json).toMatchObject({ Success: true, ErrorCode: "" })
        expect(old.status).toBe(401)
        expect(old.json).toMatchObject({ Success: false, ErrorCode: "ExpiredToken" })
        await sim.close()
    })

    it("refuses an unknown app, a wrong code, a made-up token and a cut connection", async () => {
        const sim = await build()
        const app = await misaApp(sim)
        const ask = (clientid: string, code: string) =>
            sim.call("POST", `${MISA_BASE}/token`, {
                headers: { clientid },
                json: { access_code: code, org_company_code: "demoshop" },
            })

        const stranger = await ask("someone", "x")
        const wrongCode = await ask(app.clientId, "wrong")
        const forged = await sim.call("POST", `${MISA_BASE}/get_dictionary`, {
            headers: { ...app.headers, "x-misa-accesstoken": "forged" },
            json: INVENTORY,
        })
        await sim.act("connection", { connected: false })
        const cut = await app.post("get_dictionary", INVENTORY)

        expect(stranger.json).toMatchObject({ Success: false, ErrorCode: "InvalidAppID" })
        expect(wrongCode.json).toMatchObject({ Success: false, ErrorCode: "InvalidParam" })
        expect(forged.json).toMatchObject({ Success: false, ErrorCode: "InvalidAccessToken" })
        expect(cut.json).toMatchObject({ Success: false, ErrorCode: "AppIDDisconnect" })
        await sim.close()
    })

    it("allows ten token calls a minute, and says when to come back", async () => {
        const sim = await build()
        const calls = []
        for (let index = 0; index < 11; index += 1) calls.push((await misaApp(sim)).headers["x-misa-accesstoken"])
        const refused = await sim.call("POST", `${MISA_BASE}/token`, {
            headers: { clientid: sim.settings.values.clientId ?? "" },
            json: { access_code: sim.settings.values.accessCode, org_company_code: "demoshop" },
        })

        expect(calls[10]).toBe("undefined")
        expect(refused.status).toBe(429)
        expect(refused.json).toMatchObject({ ErrorCode: "TooManyRequests" })
        expect(String(at(refused.json, "RetryAt"))).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
        await sim.close()
    })
})

describe("the MISA token in the log and in the fault modes", () => {
    it("keeps the access code and the token out of the log", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        const lines = JSON.stringify(await sim.log())

        expect(lines).not.toContain(sim.settings.values.accessCode)
        expect(lines).not.toContain(app.headers["x-misa-accesstoken"])
        await sim.close()
    })

    it("answers the vendor's own shape in the fault modes", async () => {
        const sim = await build()
        const app = await misaApp(sim)

        await sim.setMode("error", { times: 1 })
        const failed = await app.post("get_dictionary", INVENTORY)
        await sim.setMode("expired")
        const expired = await app.post("get_dictionary", INVENTORY)
        const again = await (await misaApp(sim)).post("get_dictionary", INVENTORY)

        expect(failed.status).toBe(500)
        expect(failed.json).toMatchObject({ Success: false, ErrorCode: "Exception" })
        expect(expired.json).toMatchObject({ Success: false, ErrorCode: "ExpiredToken" })
        expect(again.json).toMatchObject({ Success: true })
        await sim.close()
    })
})
