// A spec that starts a simulator opens real ports. An open port keeps jest alive for ever, and a failed expectation skips the
// `close()` that stands after it, so every such spec stops them in `afterEach(stopSimulations)`, whatever happened.
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"

const ROOT = path.resolve(import.meta.dirname, "../../..")
const SOURCES = path.join(ROOT, "be/src")

/** What a spec calls to start a simulator, alone, with its stories or behind the MCP server. */
const STARTS = /\b(?:createSimulationHarness|startModule|openStory|mcpClient)\(/
/** What starts a module over the engine past the list of those to stop. */
const STARTS_UNSEEN = /simulationProviders\([\s\S]*\bmoduleRef\.init\(/
const STOPS = /^afterEach\(stopSimulations\)$/m

const specs = readdirSync(SOURCES, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith("spec.ts"))
    .map((file) => ({
        name: `be/src/${file.replaceAll("\\", "/")}`,
        text: readFileSync(path.join(SOURCES, file), "utf8"),
    }))
const starting = specs.filter(({ text }) => STARTS.test(text))
assert.ok(starting.length > 0, "no spec starts a simulator: the names this check looks for are gone")

const open = starting.filter(({ text }) => !STOPS.test(text)).map(({ name }) => name)
assert.deepEqual(open, [], "these specs start a simulator without afterEach(stopSimulations)")
const unseen = specs.filter(({ text }) => STARTS_UNSEEN.test(text)).map(({ name }) => name)
assert.deepEqual(unseen, [], "these specs start a simulator with moduleRef.init(): use startModule(moduleRef)")

console.log(`stopped-simulations: ${starting.length} passed`)
