// The connect AI page builds the setup text of each AI program in fe/apps/web/src/hooks/mcp and holds a new access key
// only while it is on screen. This runs those modules: the texts, the tool names against the contract of the MCP door,
// the writes that make and revoke a key, and what is left of a key after it is put away.
import assert from "node:assert/strict"
import { existsSync, readFileSync, statSync } from "node:fs"
import { registerHooks } from "node:module"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import ts from "typescript"

const ROOT = path.resolve(import.meta.dirname, "../../..")
const WEB = path.join(ROOT, "fe/apps/web/src")

/** The fakes the modules under test meet in place of React, SWR and the hooks around them. */
interface Fakes {
    cells: Array<unknown>
    at: number
    swr: Record<string, () => unknown>
    mutationOptions: unknown
}
const fakes: Fakes = { cells: [], at: 0, swr: {}, mutationOptions: undefined }
Object.assign(globalThis, { connectFakes: fakes })

const STUBS: Readonly<Record<string, string>> = {
    react: `
        const fakes = globalThis.connectFakes
        export const useState = (first) => {
            const at = fakes.at++
            if (!(at in fakes.cells)) fakes.cells[at] = first
            return [fakes.cells[at], (next) => { fakes.cells[at] = typeof next === "function" ? next(fakes.cells[at]) : next }]
        }
        export const useRef = (first) => {
            const at = fakes.at++
            if (!(at in fakes.cells)) fakes.cells[at] = { current: first }
            return fakes.cells[at]
        }
        export const useEffect = () => {}
    `,
    "swr/mutation": `export default (key, fetcher, options) => (globalThis.connectFakes.mutationOptions = options)`,
    "@/hooks/swr": ["useGetMcpKeysSwr", "usePostMcpKeySwr", "useDeleteMcpKeySwr"]
        .map((name) => `export const ${name} = () => globalThis.connectFakes.swr.${name}()`)
        .join("\n"),
    "@/modules/api": `export const postMcpKey = () => {}`,
}

const REAL: Readonly<Record<string, string>> = {
    "@/modules/config": path.join(WEB, "modules/config/mcp.ts"),
    "@/hooks/reuseables": path.join(WEB, "hooks/reuseables/useCopy.ts"),
}

const sourceOf = (base: string): string | undefined =>
    [base, `${base}.ts`].find((each) => existsSync(each) && statSync(each).isFile())

registerHooks({
    resolve: (specifier, context, next) => {
        const stub = STUBS[specifier]
        if (stub !== undefined) {
            return { url: `data:text/javascript,${encodeURIComponent(stub)}`, format: "module", shortCircuit: true }
        }
        const parent = context.parentURL?.startsWith("file:") ? path.dirname(fileURLToPath(context.parentURL)) : ROOT
        const relative = specifier.startsWith(".") && !(context.parentURL ?? "").includes("node_modules")
        const base = REAL[specifier] ?? (relative ? path.resolve(parent, specifier) : undefined)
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

const load = async (file: string) => import(pathToFileURL(path.join(WEB, file)).href)
const config: typeof import("../../../fe/apps/web/src/modules/config/mcp.ts") = await load("modules/config/mcp.ts")
const texts = await load("hooks/mcp/mcp.shared.ts")
const commands = await load("hooks/mcp/useMcpKeyCommands.ts")
const revoking = await load("hooks/mcp/useMcpRevoke.ts")
const shown = await load("hooks/mcp/useMcpShown.ts")
const written = await load("hooks/swr/api/rest/mutations/usePostMcpKeySwr.ts")

/** Mounts a hook afresh and gives the call that renders it again. */
const mount = <T,>(hook: () => T): (() => T) => {
    fakes.cells = []
    return () => {
        fakes.at = 0
        return hook()
    }
}

const failures: Array<string> = []
let passed = 0
const test = async (name: string, run: () => unknown): Promise<void> => {
    try {
        await run()
        passed += 1
    } catch (error) {
        failures.push(
            `${name}\n    ${error instanceof Error ? error.message.split("\n").join("\n    ") : String(error)}`,
        )
    }
}

const URL_OF_DOOR = "https://door.example.test/mcp"
const MADE = { id: "1", name: "laptop", key: "apisim_1.secret" }

await test("every sample holds the placeholder and the address it was given", () => {
    for (const client of texts.MCP_CLIENTS) {
        const text: string = texts.setupTextOf(client, URL_OF_DOOR)
        assert.ok(text.includes(URL_OF_DOOR), client)
        assert.ok(text.includes("Bearer apisim_…"), client)
        assert.ok(!/apisim_[A-Za-z0-9]/.test(text), client)
    }
})
await test("a new key stands in the header of every text, once", () => {
    for (const client of texts.MCP_CLIENTS) {
        assert.equal(texts.setupTextOf(client, URL_OF_DOOR, MADE.key).split(MADE.key).length, 2, client)
    }
})
await test("the Claude Code command and the Cursor and Codex files have the documented shape", () => {
    assert.equal(
        texts.setupTextOf("claude", URL_OF_DOOR, "K"),
        `claude mcp add --scope user --transport http api-sim ${URL_OF_DOOR} --header "Authorization: Bearer K"`,
    )
    assert.deepEqual(JSON.parse(texts.setupTextOf("cursor", URL_OF_DOOR, "K")), {
        mcpServers: { "api-sim": { url: URL_OF_DOOR, headers: { Authorization: "Bearer K" } } },
    })
    assert.equal(
        texts.setupTextOf("codex", URL_OF_DOOR, "K"),
        `[mcp_servers.api-sim]\nurl = "${URL_OF_DOOR}"\n\n[mcp_servers.api-sim.http_headers]\nAuthorization = "Bearer K"`,
    )
})
await test("the page lists the tools the MCP door serves", () => {
    const contract = JSON.parse(readFileSync(path.join(ROOT, "be/contracts/api/api-sim@1.tools.json"), "utf8"))
    const served: Array<string> = (contract.tools ?? contract).map((tool: { name: string }) => tool.name)
    assert.deepEqual([...config.MCP_TOOL_NAMES].sort(), served.sort())
})

const calls: Array<string> = []
let refusal: Error | undefined
let posted: Error | undefined
let removed: Error | undefined
fakes.swr = {
    useGetMcpKeysSwr: () => ({ mutate: () => Promise.resolve(calls.push("read again")) }),
    usePostMcpKeySwr: () => ({
        error: posted,
        isMutating: false,
        trigger: (name: string) => {
            calls.push(`post ${name}`)
            posted = refusal
            return refusal === undefined ? Promise.resolve(MADE) : Promise.reject(refusal)
        },
        reset: () => {
            calls.push("let go of the answer")
            posted = undefined
        },
    }),
    useDeleteMcpKeySwr: () => ({
        error: removed,
        trigger: (id: string) => {
            calls.push(`delete ${id}`)
            removed = refusal
            return refusal === undefined ? Promise.resolve({ status: "ok" }) : Promise.reject(refusal)
        },
        reset: () => {
            removed = undefined
        },
    }),
}

await test("making a key answers it, lets go of the write and reads the list again", async () => {
    const render = mount<any>(commands.useMcpKeyCommands)
    calls.length = 0
    assert.equal(await render().make("laptop"), MADE)
    assert.deepEqual(calls, ["post laptop", "let go of the answer", "read again"])
})
await test("a full account is told apart from any other refusal", async () => {
    const render = mount<any>(commands.useMcpKeyCommands)
    refusal = Object.assign(new Error("full"), { code: "ACCESS_KEYS_LIMIT_REACHED" })
    assert.equal(await render().make("a"), undefined)
    assert.equal(render().makeProblem, "limit")
    refusal = new Error("network")
    await render().make("a")
    assert.equal(render().makeProblem, "failed")
    refusal = undefined
    posted = undefined
})
await test("revoking answers false when the server refuses", async () => {
    const render = mount<any>(commands.useMcpKeyCommands)
    calls.length = 0
    assert.equal(await render().revoke("9"), true)
    assert.deepEqual(calls, ["delete 9", "read again"])
    refusal = new Error("network")
    assert.equal(await render().revoke("9"), false)
    assert.equal(render().revokeProblem, "failed")
    refusal = undefined
    removed = undefined
})
await test("the answer that holds a key is never written into the SWR cache", () => {
    written.usePostMcpKeySwr()
    assert.deepEqual(fakes.mutationOptions, { populateCache: false, revalidate: false })
})
await test("revoking asks first and keeps the question when it fails", async () => {
    let answer = false
    const asked: Array<string> = []
    const render = mount<any>(() =>
        revoking.useMcpRevoke({
            reset: () => undefined,
            revokeProblem: null,
            revoke: async (id: string) => {
                asked.push(id)
                return answer
            },
        }),
    )
    render().askRevoke({ id: "7" })
    assert.deepEqual(asked, [])
    assert.equal(await render().revoke(), false)
    assert.equal(render().revoking.id, "7")
    answer = true
    assert.equal(await render().revoke(), true)
    assert.equal(render().revoking, undefined)
})

const clipboard: Array<string> = []
let isRefusing = false
Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
        clipboard: {
            writeText: async (text: string) => {
                if (isRefusing) throw new Error("refused")
                clipboard.push(text)
            },
        },
    },
})

await test("closing before anything is copied asks, and putting a key away leaves nothing of it", () => {
    const render = mount<any>(shown.useMcpShown)
    render().show(MADE)
    render().close()
    assert.equal(render().reveal.isLeaving, true)
    render().keepOpen()
    assert.equal(render().reveal.isLeaving, false)
    render().forget()
    assert.equal(render().reveal, null)
    assert.ok(!JSON.stringify(fakes.cells).includes(MADE.key))
})
await test("a text counts as copied only once the browser took it", async () => {
    const render = mount<any>(shown.useMcpShown)
    render().show(MADE)
    isRefusing = true
    await render().copySetup("text")
    assert.equal(render().reveal.isSetupCopied, false)
    assert.equal(render().hasCopyFailed, true)
    isRefusing = false
    await render().copySetup("text")
    assert.equal(render().reveal.isSetupCopied, true)
})
await test("a key copied alone may be closed without a question", async () => {
    const render = mount<any>(shown.useMcpShown)
    render().show(MADE)
    await render().copyKey()
    assert.equal(clipboard.at(-1), MADE.key)
    render().close()
    assert.equal(render().reveal, null)
})

if (failures.length > 0) {
    console.error(`connect-setup: ${failures.length} failed, ${passed} passed\n  ${failures.join("\n  ")}`)
    process.exit(1)
}
console.log(`connect-setup: ${passed} passed`)
// The copy hook leaves a timer behind.
process.exit(0)
