// The permission pages send what fe/apps/web/src/hooks/sim/sim.shared.ts builds (consentAnswer). This hands that very
// body, for allow, deny and a partial grant at each vendor, to the schema and the sign-in action of the back end.
import assert from "node:assert/strict"
import { existsSync, readFileSync, statSync } from "node:fs"
import { registerHooks } from "node:module"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import ts from "typescript"

const ROOT = path.resolve(import.meta.dirname, "../../..")
const ALIASES: ReadonlyArray<readonly [string, string]> = [
    ["@/", path.join(ROOT, "fe/apps/web/src")],
    ["@modules/", path.join(ROOT, "be/src/modules")],
]

const sourceOf = (base: string): string | undefined =>
    [base, `${base}.ts`, path.join(base, "index.ts")].find((each) => existsSync(each) && statSync(each).isFile())

// The two sides are written for a bundler and for tsc: their aliases and extensionless imports are resolved here.
registerHooks({
    resolve: (specifier, context, next) => {
        const alias = ALIASES.find(([prefix]) => specifier.startsWith(prefix))
        const parent = context.parentURL?.startsWith("file:") ? path.dirname(fileURLToPath(context.parentURL)) : ROOT
        const base =
            alias === undefined
                ? specifier.startsWith(".") && !(context.parentURL ?? "").includes("node_modules")
                    ? path.resolve(parent, specifier)
                    : undefined
                : path.join(alias[1], specifier.slice(alias[0].length))
        const file = base === undefined ? undefined : sourceOf(base)
        if (file === undefined || !file.endsWith(".ts")) return next(specifier, context)
        return { url: pathToFileURL(file).href, format: "module", shortCircuit: true }
    },
    load: (url, context, next) => {
        if (!url.startsWith("file:") || !url.endsWith(".ts") || url.includes("node_modules")) return next(url, context)
        const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
            compilerOptions: {
                module: ts.ModuleKind.ESNext,
                target: ts.ScriptTarget.ES2023,
                experimentalDecorators: true,
                emitDecoratorMetadata: true,
            },
        })
        return { format: "module", source: outputText, shortCircuit: true }
    },
})

const load = async (file: string) => import(pathToFileURL(path.join(ROOT, file)).href)
const web: typeof import("../../../fe/apps/web/src/hooks/sim/sim.shared.ts") = await load(
    "fe/apps/web/src/hooks/sim/sim.shared.ts",
)

const NOW = "2026-01-19T02:10:00.000Z"
const REDIRECT = "http://app.example.test/callback"
const PROFILES = [{ id: "p-an", name: "Nguyễn Thị An", email: "an@example.test", phone: "84900000001", color: "teal" }]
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

interface Grant {
    readonly profileId?: string
    readonly scopes?: ReadonlyArray<string>
    readonly pageIds?: ReadonlyArray<string>
}

interface VendorState {
    signInRequests: Array<object>
    codes: Array<Grant>
    readonly pages?: ReadonlyArray<{ readonly id: string }>
}

interface SignIn {
    readonly name: string
    readonly input: { safeParse: (value: unknown) => object }
    readonly run: (input: unknown, context: unknown) => unknown
}

const { SAMPLE_SHOP } = await load("be/src/modules/platform/simulation/shop.policy.ts")
/** What the built-in shop starts with. */
const OPENING = { shop: SAMPLE_SHOP, part: "", content: "sample" }

const contextOf = (state: unknown) => ({
    connection: SAMPLE_SHOP.id,
    shop: SAMPLE_SHOP,
    pictureUrl: (id: string) => `http://127.0.0.1:4999/_pictures/${id}`,
    state,
    settings: { webhookUrl: "http://app.example.test/webhook", values: {} },
    profiles: PROFILES,
    origin: "http://127.0.0.1:4999",
    now: () => new Date(NOW),
    realNow: () => new Date(NOW),
    randomHex: (length: number) => "a1b2c3d4".repeat(Math.ceil(length / 8)).slice(0, length),
    nextNumber: (_sequence: string, first: number) => first + 1,
    emit: () => "delivery-1",
    probe: async () => null,
    screenUrl: (screen: string) => `http://127.0.0.1:4900${screen}`,
    after: () => undefined,
})

const VENDORS = [
    { id: "meta", actions: "actions", list: "META_ACTIONS", seedFile: "seed", seed: "metaSeed" },
    { id: "google", actions: "google-action", list: "GOOGLE_ACTIONS", seedFile: "google-seed", seed: "googleSeed" },
    { id: "tiktok", actions: "tiktok-action", list: "TIKTOK_ACTIONS", seedFile: "tiktok-seed", seed: "tiktokSeed" },
    { id: "zalo", actions: "zalo-action", list: "ZALO_ACTIONS", seedFile: "zalo-seed", seed: "zaloSeed" },
] as const

const ASKED = ["pages_messaging", "pages_show_list"]

for (const vendor of VENDORS) {
    const domain = `be/src/modules/domain/${vendor.id}`
    const actions: ReadonlyArray<SignIn> = (await load(`${domain}/${vendor.actions}.policy.ts`))[vendor.list]
    const seed: (now: Date, opening: typeof OPENING) => VendorState = (
        await load(`${domain}/${vendor.seedFile}.policy.ts`)
    )[vendor.seed]
    const signIn = actions.find((each) => each.name === "sign-in")

    /** Opens one request, answers it as the page does and gives back what was sent and what the vendor kept. */
    const answer = async (allow: boolean, scopes: ReadonlyArray<string>, pageIds: ReadonlyArray<string> = []) => {
        assert.ok(signIn, `${vendor.id} has no sign-in action`)
        const state = seed(new Date(NOW), OPENING)
        state.codes = []
        state.signInRequests = [
            {
                id: "r-1",
                clientId: "client",
                clientKey: "client",
                appId: "app",
                redirectUri: REDIRECT,
                state: "s-1",
                scopes: ASKED,
                offline: false,
                codeChallenge: null,
                at: NOW,
            },
        ]
        const body = web.consentAnswer(vendor.id, { requestId: "r-1", allow, profileId: "p-an", pageIds, scopes })
        const read = signIn.input.safeParse(body)
        assert.ok("success" in read && read.success === true, `the schema refuses ${JSON.stringify(body)}`)
        const outcome = (await signIn.run(body, contextOf(state))) as { result: { redirectTo: string } }
        assert.deepEqual(state.signInRequests, [], "the request stays open")
        const back = new URL(outcome.result.redirectTo)
        assert.equal(`${back.origin}${back.pathname}`, REDIRECT)
        assert.ok(web.isWebAddress(outcome.result.redirectTo))
        return { body, state, back: back.searchParams }
    }

    const person = vendor.id === "zalo" ? {} : { profileId: "p-an" }

    await test(`${vendor.id}: a refusal sends the request and allow false, and gives the app no code`, async () => {
        const { body, state, back } = await answer(false, ASKED)
        assert.deepEqual(body, { requestId: "r-1", allow: false })
        assert.equal(back.get("error"), "access_denied")
        assert.equal(back.get("code"), null)
        assert.deepEqual(state.codes, [])
    })

    await test(`${vendor.id}: an allow sends what the vendor takes, and the app gets a code`, async () => {
        const pageIds = vendor.id === "meta" ? (seed(new Date(NOW), OPENING).pages ?? []).map((page) => page.id) : []
        const { body, state, back } = await answer(true, ASKED, pageIds)
        const granted = vendor.id === "zalo" ? {} : { scopes: ASKED }
        const pages = vendor.id === "meta" ? { pageIds } : {}
        assert.deepEqual(body, { requestId: "r-1", allow: true, ...person, ...granted, ...pages })
        assert.ok(back.get("code"))
        assert.equal(back.get("state"), "s-1")
        assert.equal(state.codes.length, 1)
    })

    // Zalo grants its Official Account as a whole: there is nothing to grant in part.
    if (vendor.id === "zalo") continue

    await test(`${vendor.id}: a partial grant keeps only what stayed ticked`, async () => {
        const scopes = ASKED.slice(0, 1)
        const pageIds =
            vendor.id === "meta" ? (seed(new Date(NOW), OPENING).pages ?? []).slice(0, 1).map((page) => page.id) : []
        const { state } = await answer(true, scopes, pageIds)
        const [code] = state.codes
        assert.equal(code?.profileId, "p-an")
        assert.deepEqual(code.scopes, scopes)
        if (vendor.id === "meta") assert.deepEqual(code.pageIds, pageIds)
    })
}

if (failures.length > 0) {
    process.stderr.write(`consent-answers: ${failures.length} failed, ${passed} passed\n${failures.join("\n")}\n`)
    process.exitCode = 1
} else process.stdout.write(`consent-answers: ${passed} passed\n`)
