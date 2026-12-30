// What a skin of a desk stands on: the places it can be in, its own pages, and the parsed records the reader hands it.
// Run: node ext/rules/project/desk-skin.mts
import assert from "node:assert/strict"
import { existsSync, readFileSync, statSync } from "node:fs"
import { registerHooks } from "node:module"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import ts from "typescript"

const ROOT = path.resolve(import.meta.dirname, "../../..")
const WEB = path.join(ROOT, "fe/apps/web/src")

const sourceOf = (base: string): string | undefined =>
    [base, `${base}.ts`, path.join(base, "index.ts")].find((each) => existsSync(each) && statSync(each).isFile())

registerHooks({
    resolve: (specifier, context, next) => {
        const parent = context.parentURL?.startsWith("file:") ? path.dirname(fileURLToPath(context.parentURL)) : ROOT
        const isOwn = specifier.startsWith(".") && !(context.parentURL ?? "").includes("node_modules")
        const own = isOwn ? path.resolve(parent, specifier) : undefined
        const base = specifier.startsWith("@/") ? path.join(WEB, specifier.slice(2)) : own
        const file = base === undefined ? undefined : sourceOf(base)
        if (file === undefined || !file.endsWith(".ts")) return next(specifier, context)
        return { url: pathToFileURL(file).href, format: "module", shortCircuit: true }
    },
    load: (url, context, next) => {
        if (!url.startsWith("file:") || !url.endsWith(".ts") || url.includes("node_modules")) return next(url, context)
        const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
            compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
        })
        return { format: "module", source: outputText, shortCircuit: true }
    },
})

const desk: typeof import("../../../fe/apps/web/src/modules/desk/index.ts") = await import(
    pathToFileURL(path.join(WEB, "modules/desk/index.ts")).href
)
const { DESKS, startPlace, goToPage, openKind, openRow, waitFor, stepBack, screenOf, paneAfterJob } = desk

const failures: Array<string> = []
let passed = 0
const test = (name: string, run: () => void): void => {
    try {
        run()
        passed += 1
    } catch (error) {
        failures.push(`${name}\n    ${error instanceof Error ? error.message : String(error)}`)
    }
}

const JOB = { id: "lost", label: "Lost", isDanger: true, run: { action: "x", body: {} }, ask: null }
const FORM_JOB = { ...JOB, run: null, ask: { actionId: "x.y", values: {} } }

test("a skin opens on the list, or on the page it names, without moving", () => {
    assert.equal(startPlace().page, null)
    assert.equal(startPlace("list").page, null)
    assert.equal(startPlace("overview").page, "overview")
    assert.equal(startPlace("overview").isMoved, false)
})

test("go opens a page of the skin and drops the record and the job", () => {
    const open = waitFor(openRow(startPlace(), "r1"), "r1", JOB)
    const page = goToPage(open, "cart")
    assert.deepEqual([page.page, page.rowId, page.waiting, page.isMoved], ["cart", "", null, true])
    assert.equal(goToPage(page, "list").page, null)
    assert.equal(openKind(page, "lead").page, null)
})

test("back leaves the job first, then the record", () => {
    const waiting = waitFor(openRow(startPlace(), "r1"), "r1", JOB)
    const onRow = stepBack(waiting)
    assert.deepEqual([onRow.waiting, onRow.rowId], [null, "r1"])
    assert.equal(stepBack(onRow).rowId, "")
})

test("the screen follows the place", () => {
    assert.equal(screenOf(startPlace(), 0, false), "empty")
    assert.equal(screenOf(startPlace(), 2, false), "list")
    assert.equal(screenOf(openRow(startPlace(), "r1"), 2, true), "record")
    assert.equal(screenOf(waitFor(startPlace(), "r1", JOB), 2, true), "dialog")
    assert.equal(screenOf(waitFor(startPlace(), "", FORM_JOB), 0, false), "form")
})

const ROW = {
    id: "l1",
    title: "t",
    createdon: "2026-01-01T00:00:00Z",
    statecode: 0,
    statuscode: 1,
    columns: {},
    modifiedon: "2026-01-01T00:00:00Z",
    lookups: {},
}
const STATE = {
    organizationName: "Shop",
    environment: "shop",
    logo: null,
    users: [{ id: "u", fullname: "Seller" }],
    tables: { lead: [ROW], contact: [], account: [], opportunity: [] },
}

test("the reader hands the parsed records with the rows, and nothing for data that is not the vendor's", () => {
    const read = DESKS.dynamics365
    assert.ok(read)
    const made = read(STATE, (key) => key)
    assert.equal(made.state?.vendor, "dynamics365")
    assert.equal(made.state?.data.tables.lead[0]?.statuscode, 1)
    assert.equal(read({}, (key) => key).state, null)
})

test("each way a skin comes in has its rule, and reduced motion stops it", () => {
    const css = readFileSync(path.join(WEB, "app/site.fragment.css"), "utf8")
    for (const motion of ["push", "sheet"]) assert.ok(css.includes(`.site-desk-motion[data-motion="${motion}"]`))
    assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.site-desk-motion\[data-motion\]/)
})

test("a job pressed in a drawer closes it, the phone over the whole window stays", () => {
    for (const drawer of ["cast", "traffic", "other"] as const) assert.equal(paneAfterJob(drawer), null)
    assert.equal(paneAfterJob("zoom"), "zoom")
    assert.equal(paneAfterJob(null), null)
    const aside = readFileSync(path.join(WEB, "components/blocks/DeskAside/index.tsx"), "utf8")
    assert.match(aside, /stage\.on\.press\([^\n]*\n\s*uncover\(\)\n\s*focusScreen\(\)/)
})

for (const failure of failures) console.log(failure)
console.log(`desk-skin: ${failures.length === 0 ? `${passed} passed` : `${failures.length} failed, ${passed} passed`}`)
process.exitCode = failures.length === 0 ? 0 : 1
