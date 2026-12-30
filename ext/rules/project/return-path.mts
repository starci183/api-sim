// After signing in, the web app sends the reader to the `next` of the address, which anybody can write into a link. This
// runs the function that decides, fe/apps/web/src/modules/routes, against addresses that lead a browser off this site.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { registerHooks } from "node:module"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import ts from "typescript"

const ROUTES = path.resolve(import.meta.dirname, "../../../fe/apps/web/src/modules/routes")

const STUBS: Readonly<Record<string, string>> = {
    "@starci/next-i18n/navigation": "export const createI18nNavigation = () => ({})",
    "@/modules/i18n": "export const i18n = {}",
}

registerHooks({
    resolve: (specifier, context, next) => {
        const stub = STUBS[specifier]
        if (stub !== undefined) {
            return { url: `data:text/javascript,${encodeURIComponent(stub)}`, format: "module", shortCircuit: true }
        }
        if (specifier.startsWith("./") && context.parentURL?.startsWith(pathToFileURL(ROUTES).href)) {
            return next(`${specifier}.ts`, context)
        }
        return next(specifier, context)
    },
    load: (url, context, next) => {
        if (!url.startsWith("file:") || !url.endsWith(".ts") || url.includes("node_modules")) return next(url, context)
        const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
            compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
        })
        return { format: "module", source: outputText, shortCircuit: true }
    },
})

const { safeNextPath } = await import(pathToFileURL(path.join(ROUTES, "index.ts")).href)

/** Where a browser on this site ends up when it is given the answer. */
const HERE = "https://sim.example.test"
const landsOn = (answer: string): string => new URL(answer, `${HERE}/auth/signin`).origin

const HOSTILE: ReadonlyArray<string> = [
    "//evil.example",
    "///evil.example",
    "https://evil.example",
    "javascript:alert(1)",
    "\\\\evil.example",
    "/\\evil.example",
    "/logs\\..\\\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r/evil.example",
    "\t//evil.example",
    " //evil.example",
    "/\u0000/evil.example",
    "/\u007F/evil.example",
    "/\u0085/evil.example",
    "/logs\t",
    "/.//evil.example",
    "/x/..//evil.example",
    "evil.example",
    "",
]
const KEPT: ReadonlyArray<string> = [
    "/overview",
    "/logs?vendor=sepay",
    "/sepay?tab=webhook",
    "/zalo?tab=chat&q=a%20b#last",
    "/google/consent?redirect_uri=http%3A%2F%2F127.0.0.1%3A4777%2Fcb",
    "/logs?note=%09",
]
const ENTRANCES: ReadonlyArray<string> = ["/", "/auth/signin", "/auth/signin?next=%2Flogs", "/auth/signup"]

const failures: Array<string> = []
const check = (name: string, run: () => void): void => {
    try {
        run()
    } catch (error) {
        failures.push(`${name}: ${error instanceof Error ? error.message.split("\n", 1)[0] : String(error)}`)
    }
}
for (const next of HOSTILE) {
    check(`refuses ${JSON.stringify(next)}`, () => {
        const answer: string = safeNextPath(next)
        assert.equal(landsOn(answer), HERE)
        assert.equal(answer, "/overview")
    })
}
for (const next of KEPT) check(`keeps ${next}`, () => assert.equal(safeNextPath(next), next))
for (const next of ENTRANCES) check(`never returns to ${next}`, () => assert.equal(safeNextPath(next), "/overview"))
check("no address at all", () => assert.equal(safeNextPath(undefined), "/overview"))

if (failures.length > 0) {
    console.error(`return-path: ${failures.length} failed\n  ${failures.join("\n  ")}`)
    process.exit(1)
}
console.log(`return-path: ${HOSTILE.length + KEPT.length + ENTRANCES.length + 1} passed`)
