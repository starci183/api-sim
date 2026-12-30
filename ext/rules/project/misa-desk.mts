// What the MISA AMIS skin shows of a voucher: its sums agree, a booked one stands on the voucher list, the newest first.
// Run: node ext/rules/project/misa-desk.mts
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

const sale = (id: string, status: number) => ({
    id,
    orgRefNo: "SO-1044",
    voucherType: 13,
    status,
    refNoFinance: status === 1 ? "BH00031" : "",
    errorMessage: "",
    createdAt: "2026-12-30T02:00:00.000Z",
    voucher: {
        total_sale_amount: 450_000,
        total_vat_amount: 45_000,
        total_amount: 495_000,
        detail: [{ inventory_item_code: "LY01", quantity: 3, unit_price: 150_000, amount: 450_000 }],
    },
})

const item = { id: "i1", name: "Ly gốm", data: { inventory_item_code: "LY01", unit_name: "Cái" } }
const STATE = {
    companyName: "Tiệm Mẫu",
    connected: true,
    requests: [sale("r1", 1), sale("r2", 0)],
    objects: [],
    items: [item],
}

const read = desk.DESKS.misa
assert.ok(read)
const made = read(STATE, (key) => key)
const rowsOf = (id: string) => made.kinds.find((kind) => kind.id === id)?.rows ?? []

test("the lines add up to the goods, the tax and the total", () => {
    assert.equal(made.state?.vendor, "misa")
    if (made.state?.vendor !== "misa") return
    const [request] = made.state.data.requests
    assert.ok(request)
    const lines = request.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
    assert.deepEqual([lines, request.goodsTotal, request.vatTotal, request.total], [450_000, 450_000, 45_000, 495_000])
    assert.equal(request.goodsTotal + request.vatTotal, request.total)
    assert.deepEqual([request.lines[0]?.name, request.lines[0]?.unit], ["Ly gốm", "Cái"])
})

test("the company at the top is the shop's", () => assert.equal(made.organization, "Tiệm Mẫu"))

test("the newest request is first, and only a booked one is a voucher", () => {
    assert.deepEqual(
        rowsOf("requests").map((row) => row.id),
        ["r2", "r1"],
    )
    assert.deepEqual(
        rowsOf("vouchers").map((row) => [row.id, row.title]),
        [["v:r1", "BH00031"]],
    )
    assert.deepEqual(
        rowsOf("requests")[0]?.jobs.map((job) => job.id),
        ["book", "fail"],
    )
    assert.deepEqual(rowsOf("requests")[1]?.jobs, [])
})

test("data that is not MISA's makes no records", () => assert.equal(read({}, (key) => key).state, null))

for (const failure of failures) console.log(failure)
console.log(`misa-desk: ${failures.length === 0 ? `${passed} passed` : `${failures.length} failed, ${passed} passed`}`)
process.exitCode = failures.length === 0 ? 0 : 1
