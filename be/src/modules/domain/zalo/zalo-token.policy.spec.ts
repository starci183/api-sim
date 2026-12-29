import { Test } from "@nestjs/testing"
import { createHash } from "node:crypto"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.token.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ZALO_VENDOR }, ...simulationProviders(ZALO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof ZALO_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const VERIFIER = "a-verifier-that-is-long-enough-for-pkce-0123456789"

/** A code as consent leaves it, good until ten past three. */
const codeKept = (sim: SimulationHarness, codeChallenge: string | null = null) => {
    Object.assign(Object(sim.state), {
        codes: [{ code: "code-1", codeChallenge, expiresAt: "2026-01-15T03:10:00.000Z" }],
    })
}

/** The token call with the right app unless `form` or `secret` says otherwise. */
const token = (sim: SimulationHarness, form: Record<string, string>, secret?: string) =>
    sim.call("POST", "/v4/oa/access_token", {
        headers: { secret_key: secret ?? sim.settings.values.appSecret ?? "" },
        form: { app_id: sim.settings.values.appId ?? "", ...form },
    })

const exchange = (sim: SimulationHarness, form: Record<string, string> = {}) =>
    token(sim, { grant_type: "authorization_code", code: "code-1", ...form })

/** The renewal as an app sends it: a form text. */
const renew = (sim: SimulationHarness, old: unknown) => {
    const form = new URLSearchParams(`grant_type=refresh_token&refresh_token=${String(old)}`)
    return token(sim, Object.fromEntries(form))
}

afterEach(stopSimulations)

describe("the Zalo token exchange", () => {
    it("trades a code once for a pair good for 25 hours and three months", async () => {
        const sim = await build()
        codeKept(sim)

        const first = await exchange(sim)
        const again = await exchange(sim)

        expect(["access_token", "refresh_token", "expires_in"].map((name) => at(first.json, name))).toEqual([
            at(sim.state, "tokens", "accessToken"),
            at(sim.state, "tokens", "renewalToken"),
            "90000",
        ])
        expect(at(sim.state, "tokens")).toMatchObject({
            accessExpiresAt: "2026-01-16T04:00:00.000Z",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
            accessValid: true,
        })
        expect(at(first.json, "access_token")).toMatch(/^sim_za_[0-9a-f]{64}$/)
        expect(again.json).toMatchObject({ error: -14019 })
        await sim.close()
    })

    it("refuses an unknown code, no code and a code at its expiry", async () => {
        const sim = await build()
        codeKept(sim)

        const unknown = await exchange(sim, { code: "code-2" })
        const missing = await token(sim, { grant_type: "authorization_code" })
        await sim.forward(10 * 60 * 1000)
        const late = await exchange(sim)

        expect([unknown, missing, late].map((answer) => at(answer.json, "error"))).toEqual([-14019, -14019, -14019])
        expect(at(sim.state, "tokens")).toBeNull()
        await sim.close()
    })

    it("checks the PKCE verifier and keeps the code after a wrong one", async () => {
        const sim = await build()
        codeKept(sim, createHash("sha256").update(VERIFIER).digest("base64url"))

        const missing = await exchange(sim)
        const wrong = await exchange(sim, { code_verifier: "another" })
        const right = await exchange(sim, { code_verifier: VERIFIER })

        expect([missing, wrong].map((answer) => at(answer.json, "error"))).toEqual([-14008, -14008])
        expect(at(right.json, "expires_in")).toBe("90000")
        await sim.close()
    })

    it("names a wrong app id, secret key and grant type", async () => {
        const sim = await build()
        codeKept(sim)

        const answers = [
            await exchange(sim, { app_id: "sim_za_other" }),
            await token(sim, { grant_type: "authorization_code", code: "code-1" }, "nope"),
            await token(sim, { grant_type: "password" }),
            await token(sim, {}),
        ]

        expect(answers.map((answer) => at(answer.json, "error"))).toEqual([-14002, -14004, -14003, -14003])
        await sim.close()
    })
})

describe("the Zalo refresh", () => {
    it("replaces the pair and refuses the spent refresh token", async () => {
        const sim = await build()
        codeKept(sim)
        const first = await exchange(sim)

        const next = await renew(sim, at(first.json, "refresh_token"))
        const spent = await renew(sim, at(first.json, "refresh_token"))

        expect(at(next.json, "access_token")).not.toBe(at(first.json, "access_token"))
        expect(at(sim.state, "tokens", "renewalToken")).toBe(at(next.json, "refresh_token"))
        expect(spent.json).toMatchObject({ error: -14014 })
        await sim.close()
    })

    it("refuses a refresh before any consent and at the expiry of the refresh token", async () => {
        const sim = await build()
        const never = await renew(sim, "nothing")
        codeKept(sim)
        const first = await exchange(sim)
        await sim.forward(90 * 24 * 3_600_000)

        const late = await renew(sim, at(first.json, "refresh_token"))

        expect([never, late].map((answer) => at(answer.json, "error"))).toEqual([-14014, -14014])
        await sim.close()
    })
})
