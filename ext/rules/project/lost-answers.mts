// What the web app does when an answer is late or never comes: a webhook sent again waits longer than any vendor does, a
// sign-up whose answer was lost tries the sign-in door before it says anything, and the log of an API that started anew is
// never joined to the lines held. This runs the functions that decide it, and reads each vendor's real time limit.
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
const auth: typeof import("../../../fe/apps/web/src/hooks/auth/auth.shared.ts") = await load(
    "fe/apps/web/src/hooks/auth/auth.shared.ts",
)
const log: typeof import("../../../fe/apps/web/src/modules/simulation/index.ts") = await load(
    "fe/apps/web/src/modules/simulation/index.ts",
)
const { WEBHOOK_WAIT_MS }: typeof import("../../../fe/apps/web/src/modules/config/waits.ts") = await load(
    "fe/apps/web/src/modules/config/waits.ts",
)

const NOW = "2026-01-19T02:10:00.000Z"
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

// 1. Sending again waits for the app under test, as long as the vendor does.
const POLICIES = [
    "google/google-webhook.policy.ts",
    "sapo/sapo-webhook.policy.ts",
    "haravan/haravan-webhook.policy.ts",
    "meta/webhook.policy.ts",
    "sepay/sepay-webhook.policy.ts",
    "telegram/telegram-webhook.policy.ts",
    "tiktok/tiktok-webhook.policy.ts",
    "zalo/zalo-webhook.policy.ts",
]
interface WebhookPolicy {
    readonly timeoutMs: number
}
const isPolicy = (value: unknown): value is WebhookPolicy =>
    typeof value === "object" && value !== null && "timeoutMs" in value && typeof value.timeoutMs === "number"

await test("a webhook sent again: the web waits longer than each vendor waits for the app", async () => {
    for (const file of POLICIES) {
        const policy = Object.values(await load(`be/src/modules/domain/${file}`)).find((each) => isPolicy(each))
        assert.ok(isPolicy(policy), `${file} names no time limit`)
        assert.ok(WEBHOOK_WAIT_MS >= policy.timeoutMs + 10_000, `${file} waits ${policy.timeoutMs} ms`)
    }
})
await test("the two calls that wait for webhooks ask for that time, and the forwarding server gives it", () => {
    const operations = readFileSync(path.join(ROOT, "fe/apps/web/src/modules/api/rest/sim/operations.ts"), "utf8")
    for (const name of ["postReplay", "postClock"]) {
        const [, body = ""] = operations.split(`export const ${name} = `)
        assert.match(body.split("export const ")[0] ?? "", /timeoutMs: WEBHOOK_WAIT_MS/, name)
    }
    assert.match(readFileSync(path.join(ROOT, "fe/apps/web/next.config.ts"), "utf8"), /proxyTimeout: WEBHOOK_WAIT_MS/)
})

// 2. A sign-up whose answer was lost.
const LOST = { code: "transport", kind: "unavailable", message: "" }
const TAKEN = { code: auth.TAKEN_CODE, kind: "invalid", message: "" }
const REFUSED = { code: "IDENTITY_CREDENTIALS_INVALID", kind: "refused", message: "" }
const TOO_MANY = { code: "429", kind: "unavailable", message: "" }
type Answer = typeof LOST | undefined

const signUp = async (open: Answer, enter: Answer, signIn: Answer, wasUnknown = false) => {
    const asked: Array<string> = []
    const door = (name: string, answer: Answer) => () => {
        asked.push(name)
        return Promise.resolve(answer)
    }
    const doors = { open: door("open", open), enter: door("enter", enter), signIn: door("signIn", signIn) }
    return { ...(await auth.openedAccount(doors, wasUnknown)), asked }
}

await test("sign-up answered: the reader goes in and the sign-in door is not asked", async () => {
    assert.deepEqual(await signUp(undefined, undefined, REFUSED), {
        failure: undefined,
        isUnknown: false,
        asked: ["open", "enter"],
    })
})
await test("answer lost, account made: the same details sign in once and nothing is said", async () => {
    assert.deepEqual(await signUp(LOST, REFUSED, undefined), {
        failure: undefined,
        isUnknown: false,
        asked: ["open", "signIn"],
    })
})
await test("answer lost, no account: the lost connection is said, not the refused sign-in", async () => {
    const { failure, isUnknown } = await signUp(LOST, undefined, REFUSED)
    assert.deepEqual({ failure, isUnknown }, { failure: LOST, isUnknown: false })
})
await test("both answers lost: the next press finds the address taken and signs in", async () => {
    const first = await signUp(LOST, undefined, LOST)
    assert.deepEqual([first.failure, first.isUnknown], [LOST, true])
    const second = await signUp(TAKEN, undefined, undefined, first.isUnknown)
    assert.deepEqual([second.failure, second.asked], [undefined, ["open", "signIn"]])
})
await test("an address that is really taken says so at once, also after a lost try with another password", async () => {
    assert.deepEqual(await signUp(TAKEN, undefined, undefined), { failure: TAKEN, isUnknown: false, asked: ["open"] })
    assert.equal((await signUp(TAKEN, undefined, REFUSED, true)).failure, TAKEN)
})
await test("a door knocked on too often is not a lost answer", async () => {
    assert.deepEqual((await signUp(TOO_MANY, undefined, undefined)).asked, ["open"])
})

// 3. The log of an API that started anew.
const line = (sequence: number) => ({
    sequence,
    at: NOW,
    vendor: "sepay",
    kind: "api" as const,
    method: "GET",
    target: "/",
    status: 200,
    durationMs: 1,
    mode: "normal" as const,
    requestHeaders: {},
    requestBody: "",
    responseHeaders: {},
    responseBody: "",
    signedText: null,
    deliveryId: null,
    failure: null,
})
const page = (run: string | undefined, last: number, ...sequences: ReadonlyArray<number>) => ({
    run,
    last,
    entries: sequences.map((each) => line(each)),
})
const numbersOf = (joined: ReturnType<typeof log.joinedPage>) => joined?.entries.map((each) => each.sequence)

await test("log: new lines of the same start follow the ones held, and the oldest go", () => {
    assert.deepEqual(numbersOf(log.joinedPage(page("a", 3, 1, 2, 3), page("a", 5, 4, 5), 4)), [1, 2, 3, 4, 5].slice(1))
    assert.equal(log.joinedPage(page("a", 3, 3), page("a", 5, 4, 5), 9)?.last, 5)
})
await test("log: lines an older read brought in are not dropped by the next one", () => {
    assert.deepEqual(numbersOf(log.joinedPage(page("a", 5, 1, 2, 3, 4, 5), page("a", 5), 2)), [1, 2, 3, 4, 5])
})
await test("log: another start is never joined, whatever number it has reached", () => {
    assert.equal(log.joinedPage(page("a", 40, 40), page("b", 900, 41, 900), 200), undefined)
    assert.equal(log.joinedPage(page(undefined, 40, 40), page("b", 900, 900), 200), undefined)
    assert.equal(log.joinedPage(page(undefined, 40, 40), page(undefined, 2, 2), 200), undefined)
})

if (failures.length > 0) {
    process.stderr.write(`lost-answers: ${failures.length} failed, ${passed} passed\n${failures.join("\n")}\n`)
    process.exitCode = 1
} else process.stdout.write(`lost-answers: ${passed} passed\n`)
