import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { GoogleFile, GoogleSpreadsheet, GoogleState } from "./google.contracts"
import { rangeOf, rangeText, valuesOf, writeCell, type GoogleRange } from "./google-a1.policy"
import { googleError, googleOk } from "./google-answer.policy"
import { jsonBody } from "./google-body.policy"
import { reaches, touchFile } from "./google-file.policy"
import { googleRoute } from "./google-route.policy"
import { googleValuesSchema, type GoogleValuesBody } from "./google.schema"
import { GOOGLE_SCOPES, GOOGLE_TIME_ZONE } from "./google.templates"

const BASE = "/v4/spreadsheets/:spreadsheetId"
const GRID_ROWS = 1000
const GRID_COLUMNS = 26

/** One spreadsheet the caller reaches. */
interface Opened {
    readonly context: SimulationContext<GoogleState>
    readonly file: GoogleFile
    readonly sheet: GoogleSpreadsheet
}

const on = (
    method: SimulationRoute<GoogleState>["method"],
    pattern: string,
    scopes: ReadonlyArray<string>,
    work: (request: SimulationRequest, opened: Opened) => SimulationResponse,
): SimulationRoute<GoogleState> =>
    googleRoute(method, pattern, scopes, (request, context, caller) => {
        const id = request.params.spreadsheetId
        const file = context.state.files.find((candidate) => candidate.id === id)
        const sheet = context.state.spreadsheets.find((candidate) => candidate.id === id)
        if (!file || !sheet || file.profileId !== caller.profile.id || !reaches(caller.scopes, scopes, file))
            return googleError(404, "notFound", "Requested entity was not found.")
        return work(request, { context, file, sheet })
    })

const unparsable = (text: string): SimulationResponse =>
    googleError(400, "badRequest", `Unable to parse range: ${text}`)

const block = (range: GoogleRange) => {
    const { tab, top, left, bottom, right } = range
    const values = valuesOf(range)
    return {
        range: rangeText(tab, [top, left], [bottom ?? GRID_ROWS - 1, right ?? GRID_COLUMNS - 1]),
        majorDimension: "ROWS",
        ...(values.length > 0 ? { values } : {}),
    }
}

/** Writes rows from a corner and answers what changed. */
const write = ({ context, file, sheet }: Opened, range: GoogleRange, body: GoogleValuesBody) => {
    const { tab, top, left } = range
    let cells = 0
    let widest = 0
    body.values.forEach((row, down) => {
        widest = Math.max(widest, row.length)
        row.forEach((value, across) => {
            if (value === null) return
            const text = typeof value === "boolean" ? String(value).toUpperCase() : String(value)
            writeCell(tab, top + down, left + across, text)
            cells += 1
        })
        if (!tab.appRows.includes(top + down)) tab.appRows.push(top + down)
    })
    touchFile(context, file, "app")
    const rows = body.values.length
    return {
        spreadsheetId: sheet.id,
        updatedRange: rangeText(tab, [top, left], [top + Math.max(rows, 1) - 1, left + Math.max(widest, 1) - 1]),
        updatedRows: rows,
        updatedColumns: widest,
        updatedCells: cells,
    }
}

/** The range and body of a write, or the refusal. */
const writing = (request: SimulationRequest, sheet: GoogleSpreadsheet) => {
    const text = request.params.range ?? ""
    const option = request.query.get("valueInputOption")
    if (option !== "RAW" && option !== "USER_ENTERED")
        return googleError(400, "badRequest", "'valueInputOption' is required but not specified")
    const range = rangeOf(sheet, text)
    if (!range) return unparsable(text)
    const body = jsonBody(request, googleValuesSchema)
    return body ? { range, body } : googleError(400, "badRequest", "Invalid value at 'data.values'")
}

const update = (request: SimulationRequest, opened: Opened): SimulationResponse => {
    const asked = writing(request, opened.sheet)
    if ("status" in asked) return asked
    const { range, body } = asked
    const height = range.bottom === null ? Infinity : range.bottom - range.top + 1
    const width = range.right === null ? Infinity : range.right - range.left + 1
    if (body.values.length > height || body.values.some((row) => row.length > width))
        return googleError(400, "badRequest", "Requested writing within range, but tried writing past it.")
    return googleOk(write(opened, range, body))
}

const append = (request: SimulationRequest, opened: Opened): SimulationResponse => {
    const asked = writing(request, opened.sheet)
    if ("status" in asked) return asked
    const { range, body } = asked
    // one cell is only the anchor of the search: the table it starts may be wider than it
    const anchor = range.top === range.bottom && range.left === range.right
    const before = valuesOf({ ...range, top: 0, bottom: null, right: anchor ? null : range.right })
    const top = Math.max(before.length, range.top)
    const widest = Math.max(1, ...before.map((row) => row.length))
    const table =
        before.length > range.top
            ? {
                  tableRange: rangeText(
                      range.tab,
                      [range.top, range.left],
                      [before.length - 1, range.left + widest - 1],
                  ),
              }
            : {}
    const updates = write(opened, { ...range, top }, body)
    return googleOk({ spreadsheetId: opened.sheet.id, ...table, updates })
}

const describe = (_request: SimulationRequest, { file, sheet }: Opened): SimulationResponse =>
    googleOk({
        spreadsheetId: sheet.id,
        properties: { title: file.name, locale: "vi_VN", timeZone: GOOGLE_TIME_ZONE },
        sheets: sheet.tabs.map((tab, index) => ({
            properties: {
                sheetId: index,
                title: tab.title,
                index,
                sheetType: "GRID",
                gridProperties: {
                    rowCount: Math.max(GRID_ROWS, tab.rows.length),
                    columnCount: GRID_COLUMNS,
                },
            },
        })),
        spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${sheet.id}/edit`,
    })

const read = (request: SimulationRequest, { sheet }: Opened): SimulationResponse => {
    const text = request.params.range ?? ""
    const range = rangeOf(sheet, text)
    return range ? googleOk(block(range)) : unparsable(text)
}

const batch = (request: SimulationRequest, { sheet }: Opened): SimulationResponse => {
    const texts = request.query.getAll("ranges")
    const ranges = texts.map((text) => rangeOf(sheet, text))
    const bad = ranges.indexOf(null)
    if (bad >= 0) return unparsable(texts[bad] ?? "")
    const valueRanges = ranges.filter((range): range is GoogleRange => range !== null).map((range) => block(range))
    return googleOk({ spreadsheetId: sheet.id, valueRanges })
}

/** The Sheets API of `sheets.googleapis.com`. */
export const GOOGLE_SHEETS_ROUTES: ReadonlyArray<SimulationRoute<GoogleState>> = [
    on("GET", BASE, GOOGLE_SCOPES.sheetsRead, describe),
    on("GET", `${BASE}/values:batchGet`, GOOGLE_SCOPES.sheetsRead, batch),
    on("GET", `${BASE}/values/:range`, GOOGLE_SCOPES.sheetsRead, read),
    on("PUT", `${BASE}/values/:range`, GOOGLE_SCOPES.sheetsWrite, update),
    on("POST", `${BASE}/values/:range:append`, GOOGLE_SCOPES.sheetsWrite, append),
]
