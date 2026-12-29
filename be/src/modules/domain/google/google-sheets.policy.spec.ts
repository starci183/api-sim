import { googleGrant, googleToken } from "@tests/fixtures/builders/google.builder"
import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { GOOGLE_SHEETS_ROUTES } from "./google-sheets.policy"
import { googleSeed } from "./google-seed.policy"
import { GOOGLE_VENDOR } from "./google-vendor.policy"
import { GOOGLE_MESSAGES } from "./messages/google.messages"

const SUBJECT: unique symbol = Symbol("google.sheets.policy")

/** The routes of this file, on the simulation harness, over a state the spec holds. */
const build = async (...scopes: ReadonlyArray<string>) => {
    const state = googleSeed(new Date("2026-01-15T03:00:00.000Z"))
    state.grants.push(googleGrant({ scopes: scopes.map((name) => `https://www.googleapis.com/auth/${name}`) }))
    state.tokens.push(googleToken())
    const vendor = { ...GOOGLE_VENDOR, routes: GOOGLE_SHEETS_ROUTES, seed: () => state }
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
    return { sim, state }
}

const AUTH = { authorization: "Bearer ya29.an" }

/** One member of an answer, by names and list places. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const BASE = "/v4/spreadsheets/1Pbookings"
const RAW = { valueInputOption: "RAW" }
const TAB = GOOGLE_MESSAGES.vi["seed.tab"] ?? ""

/** The path of the values of a range of the sample tab. */
const values = (cells: string) => `${BASE}/values/${encodeURIComponent(`'${TAB}'!${cells}`)}`

afterEach(stopSimulations)

describe("the Sheets API", () => {
    it("describes the spreadsheet and its tabs", async () => {
        const { sim } = await build("spreadsheets.readonly")

        const answer = await sim.call("GET", BASE, { headers: AUTH })

        expect(answer.json).toMatchObject({
            spreadsheetId: "1Pbookings",
            sheets: [{ properties: { sheetId: 0, title: TAB, gridProperties: { rowCount: 1000, columnCount: 26 } } }],
        })
        await sim.close()
    })

    it("answers 404 for a missing sheet, another person's one and a file the scope does not reach", async () => {
        const { sim, state } = await build("spreadsheets")
        const narrow = await build("drive.file")
        const file = state.files[2]
        if (file) state.files[2] = { ...file, profileId: "p-binh" }

        const theirs = await sim.call("GET", BASE, { headers: AUTH })
        const missing = await sim.call("GET", "/v4/spreadsheets/nothing", { headers: AUTH })
        const unreached = await narrow.sim.call("GET", BASE, { headers: AUTH })

        expect([theirs.status, missing.status, unreached.status]).toEqual([404, 404, 404])
        await sim.close()
        await narrow.sim.close()
    })

    it("reads a range, leaving out empty values, and several at once", async () => {
        const { sim } = await build("spreadsheets")

        const head = await sim.call("GET", values("A1:B1"), { headers: AUTH })
        const empty = await sim.call("GET", values("F9:G9"), { headers: AUTH })
        const batch = await sim.call("GET", `${BASE}/values:batchGet?ranges=A1&ranges=B1`, { headers: AUTH })
        const bad = await sim.call("GET", `${BASE}/values:batchGet?ranges=A1&ranges=Nothing`, { headers: AUTH })
        const unparsed = await sim.call("GET", `${BASE}/values/Nothing`, { headers: AUTH })

        expect(head.json).toEqual({
            range: `'${TAB}'!A1:B1`,
            majorDimension: "ROWS",
            values: [[GOOGLE_MESSAGES.vi["seed.headDate"], GOOGLE_MESSAGES.vi["seed.headCustomer"]]],
        })
        expect(empty.json).toEqual({ range: `'${TAB}'!F9:G9`, majorDimension: "ROWS" })
        expect(at(batch.json, "valueRanges", 1, "values")).toEqual([[GOOGLE_MESSAGES.vi["seed.headCustomer"]]])
        expect([bad.status, unparsed.status]).toEqual([400, 400])
        await sim.close()
    })
})

describe("the Sheets writes", () => {
    it("writes the values, a boolean in capitals and a null left as it is", async () => {
        const { sim, state } = await build("spreadsheets")

        const answer = await sim.call("PUT", values("A3:C3"), {
            headers: AUTH,
            query: RAW,
            json: { values: [["a", true, 2]] },
        })
        await sim.call("PUT", values("A3"), { headers: AUTH, query: RAW, json: { values: [[null]] } })

        expect(answer.json).toEqual({
            spreadsheetId: "1Pbookings",
            updatedRange: `'${TAB}'!A3:C3`,
            updatedRows: 1,
            updatedColumns: 3,
            updatedCells: 3,
        })
        expect(state.spreadsheets[0]?.tabs[0]?.rows[2]).toEqual(["a", "TRUE", "2"])
        expect(state.spreadsheets[0]?.tabs[0]?.appRows).toEqual([2])
        await sim.close()
    })

    it("appends below the table it found", async () => {
        const { sim, state } = await build("spreadsheets")

        const answer = await sim.call("POST", `${BASE}/values/A1:append`, {
            headers: AUTH,
            query: { valueInputOption: "USER_ENTERED" },
            json: { values: [["c"]] },
        })

        expect(answer.json).toMatchObject({
            tableRange: `'${TAB}'!A1:C2`,
            updates: { updatedRange: `'${TAB}'!A3:A3`, updatedCells: 1 },
        })
        expect(state.spreadsheets[0]?.tabs[0]?.rows[2]).toEqual(["c"])
        await sim.close()
    })

    it("never writes over rows whose first column is empty when one cell anchors the append", async () => {
        const { sim, state } = await build("spreadsheets")
        state.spreadsheets[0]?.tabs[0]?.rows.push(["", "kept"])

        const answer = await sim.call("POST", `${BASE}/values/A1:append`, {
            headers: AUTH,
            query: RAW,
            json: { values: [["d"]] },
        })

        expect(at(answer.json, "updates", "updatedRange")).toBe(`'${TAB}'!A4:A4`)
        expect(state.spreadsheets[0]?.tabs[0]?.rows.slice(2)).toEqual([["", "kept"], ["d"]])
        await sim.close()
    })

    it("refuses a write without the option, past the range, with a wrong body or a wrong scope", async () => {
        const { sim, state } = await build("spreadsheets")
        const reader = await build("spreadsheets.readonly")
        const put = (cells: string, query: Record<string, string>, json: unknown) =>
            sim.call("PUT", values(cells), { headers: AUTH, query, json })

        const refused = [
            await put("A1", {}, { values: [["x"]] }),
            await put("Z", RAW, { values: [["x"]] }),
            await put("A1", RAW, { values: [["x", "y"]] }),
            await put("A1", RAW, { values: [["x"], ["y"]] }),
            await put("A1", RAW, {}),
        ]
        const readOnly = await reader.sim.call("PUT", values("A1"), { headers: AUTH, query: RAW, json: { values: [] } })

        expect(refused.map((answer) => answer.status)).toEqual([400, 400, 400, 400, 400])
        expect(readOnly.status).toBe(403)
        expect(state.changes).toEqual([])
        await sim.close()
        await reader.sim.close()
    })
})

describe("the Sheets scopes", () => {
    it("does not let spreadsheets.readonly beside drive.file write a sheet the app did not make", async () => {
        const { sim, state } = await build("spreadsheets.readonly", "drive.file")

        const read = await sim.call("GET", values("A1"), { headers: AUTH })
        const written = await sim.call("PUT", values("A1"), { headers: AUTH, query: RAW, json: { values: [["x"]] } })

        expect([read.status, written.status]).toEqual([200, 404])
        expect(state.changes).toEqual([])
        await sim.close()
    })
})
