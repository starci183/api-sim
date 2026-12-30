// The form of a vendor action is made from its JSON Schema in fe/apps/web/src/modules/action-form. This runs that module
// for every kind of field, then for every action of every vendor on the data of a fresh simulator, and hands each
// request to the schema and to the action of the back end itself. It also lays out webhook bodies (modules/webhook-text).
import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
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

type FormModule = typeof import("../../../fe/apps/web/src/modules/action-form/index.ts")
type Action = Parameters<FormModule["firstValues"]>[0]
type Values = ReturnType<FormModule["firstValues"]>

const load = async (file: string) => import(pathToFileURL(path.join(ROOT, file)).href)
const form: FormModule = await load("fe/apps/web/src/modules/action-form/index.ts")
const { momentOf, typedMoment }: typeof import("../../../fe/apps/web/src/modules/action-form/moment.ts") = await load(
    "fe/apps/web/src/modules/action-form/moment.ts",
)
const { fieldsOf, firstValues, changedValues, settledValues, optionsOf, shownFields, problemOf, bodyOf } = form

const NOW = "2026-01-19T02:10:00.000Z"
const PROFILES = [
    { id: "p-an", name: "Nguyễn Thị An", email: "an@example.test", phone: "84900000001", color: "teal" },
    { id: "p-binh", name: "Trần Văn Bình", email: "binh@example.test", phone: "84900000002", color: "blue" },
]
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

const startOn = (state: unknown, profileId = "p-an") => ({ state, profiles: PROFILES, profileId, now: NOW })

const problemsOf = (action: Action, values: Values, state: unknown): Record<string, string> => {
    const fields = fieldsOf(action)
    return Object.fromEntries(
        shownFields(fields, values).flatMap((field) => {
            const problem = problemOf(field, values, optionsOf(field, fields, values, startOn(state)))
            return problem === undefined ? [] : [[field.name, problem]]
        }),
    )
}

// 1. One schema for each kind of field.
const kinds = (input: Record<string, unknown>, example: Record<string, unknown> = {}): Action => ({
    id: "test.kinds",
    vendor: "test",
    path: "/_sim/test/kinds",
    input: { type: "object", ...input },
    example,
})
const oneField = (schema: Record<string, unknown>, isRequired: boolean): Action =>
    kinds({ properties: { field: schema }, required: isRequired ? ["field"] : [] })
const send = (action: Action, value: Values[string]) => bodyOf(fieldsOf(action), { field: value })
const refuse = (action: Action, value: Values[string], state: unknown = {}) =>
    problemsOf(action, { field: value }, state).field

await test("text: sent as typed, left out when optional and empty, refused when required, blank or too long", () => {
    const optional = oneField({ type: "string", maxLength: 5 }, false)
    const required = oneField({ type: "string", maxLength: 5 }, true)
    assert.equal(fieldsOf(optional)[0]?.kind, "text")
    assert.deepEqual(send(optional, "abc"), { field: "abc" })
    assert.deepEqual(send(optional, ""), {})
    assert.equal(refuse(optional, ""), undefined)
    assert.equal(refuse(required, "   "), "required")
    assert.equal(refuse(required, "abcdef"), "tooLong")
})
await test("prose: a long text keeps its lines", () => {
    const action = oneField({ type: "string", maxLength: 2000 }, true)
    assert.equal(fieldsOf(action)[0]?.kind, "prose")
    assert.deepEqual(send(action, "a\nb"), { field: "a\nb" })
})
await test("number: a number and never a text, inside its bounds, zero kept", () => {
    const action = oneField({ type: "integer", exclusiveMinimum: 0, maximum: 10 }, true)
    assert.deepEqual(send(action, "7"), { field: 7 })
    assert.equal(refuse(action, "0"), "tooSmall")
    assert.equal(refuse(action, "11"), "tooLarge")
    assert.equal(refuse(action, "1.5"), "notANumber")
    assert.equal(refuse(action, "abc"), "notANumber")
    const row = oneField({ type: "integer", minimum: 0 }, true)
    assert.equal(refuse(row, "0"), undefined)
    assert.deepEqual(send(row, "0"), { field: 0 })
    assert.deepEqual(send(oneField({ type: "integer" }, false), ""), {})
})
await test("choice: opens at the default of the schema", () => {
    const action = oneField({ type: "string", enum: ["in", "out"], default: "in" }, false)
    assert.deepEqual(fieldsOf(action)[0]?.choices, ["in", "out"])
    assert.deepEqual(firstValues(action, fieldsOf(action), startOn({})), { field: "in" })
    assert.deepEqual(send(action, "out"), { field: "out" })
})
await test("switch: false is sent, not left out", () => {
    const action = oneField({ type: "boolean", default: true }, false)
    assert.deepEqual(firstValues(action, fieldsOf(action), startOn({})), { field: "true" })
    assert.deepEqual(send(action, "false"), { field: false })
    assert.deepEqual(send(action, "true"), { field: true })
})
await test("source: the first real thing, and a named lack when there is none", () => {
    const action = kinds(
        { properties: { field: { type: "string", "x-sim-source": "things" } }, required: ["field"] },
        { field: "the id of a thing" },
    )
    const fields = fieldsOf(action)
    assert.deepEqual(firstValues(action, fields, startOn({ things: [{ id: "a" }, { id: "b" }] })), { field: "a" })
    assert.deepEqual(firstValues(action, fields, startOn({ things: [] })), { field: "" })
    assert.equal(refuse(action, "", { things: [] }), "nothingToChoose")
    assert.equal(refuse(action, "", { things: [{ id: "a" }] }), "required")
    assert.deepEqual(settledValues(fields, { field: "gone" }, startOn({ things: [{ id: "b" }] })), { field: "b" })
})
await test("sources: every tick set, the ticks left are sent, an empty list too", () => {
    const items = { type: "string", "x-sim-source": "things" }
    const action = oneField({ type: "array", items }, false)
    const state = { things: [{ id: "a" }, { id: "b" }] }
    assert.equal(fieldsOf(action)[0]?.kind, "sources")
    assert.deepEqual(firstValues(action, fieldsOf(action), startOn(state)), { field: ["a", "b"] })
    assert.deepEqual(send(action, ["b"]), { field: ["b"] })
    assert.deepEqual(send(action, []), { field: [] })
})
await test("moment: Vietnam time as an instant, a day alone as a date, anything else refused", () => {
    const action = oneField({ anyOf: [{ type: "string", format: "date" }, { format: "date-time" }] }, false)
    assert.equal(fieldsOf(action)[0]?.kind, "moment")
    assert.deepEqual(send(action, "30/12/2026 15:00"), { field: "2026-12-30T08:00:00.000Z" })
    assert.deepEqual(send(action, "1/1/2027 06:30"), { field: "2026-12-31T23:30:00.000Z" })
    assert.deepEqual(send(action, "30/12/2026"), { field: "2026-12-30" })
    for (const typed of ["31/02/2026", "30/12/2026 24:00", "30/12/2026 10:60", "30-12-2026", "sau"])
        assert.equal(refuse(action, typed), "notATime", typed)
    for (const typed of ["30/12/2026 15:00", "01/01/2027 00:05", "30/12/2026"])
        assert.equal(typedMoment(momentOf(typed) ?? ""), typed)
})
await test("picture: a data URL, only beside a message that has one", () => {
    const picture = { type: "string", maxLength: 1_400_000 }
    const action = kinds({ properties: { image: { type: "boolean", default: false }, picture } })
    const fields = fieldsOf(action)
    assert.equal(fields[1]?.kind, "picture")
    assert.deepEqual(bodyOf(fields, { image: "false", picture: "data:image/png;base64,AA==" }), { image: false })
    assert.deepEqual(bodyOf(fields, { image: "true", picture: "" }), { image: true })
    assert.deepEqual(bodyOf(fields, { image: "true", picture: "data:image/png;base64,AA==" }), {
        image: true,
        picture: "data:image/png;base64,AA==",
    })
})
await test("picture: one over the limit is too big, not too long, and one taken back is left out", () => {
    const action = kinds({
        properties: { image: { type: "boolean", default: false }, picture: { type: "string", maxLength: 1_400_000 } },
    })
    const chosen = (length: number) => problemsOf(action, { image: "true", picture: "A".repeat(length) }, {}).picture
    assert.equal(chosen(1_400_001), "tooBig")
    assert.equal(chosen(1_400_000), undefined)
    assert.equal(form.megabytesOf(1_400_000), 1)
    assert.deepEqual(bodyOf(fieldsOf(action), { image: "true", picture: "" }), { image: true })
})

// 2. The real actions, on the data of a fresh simulator.
interface RealAction {
    readonly name: string
    readonly input: {
        toJSONSchema: (options: object) => Record<string, unknown>
        safeParse: (value: unknown) => object
    }
    readonly example: Record<string, unknown>
    readonly run: (input: unknown, context: unknown) => unknown
}
const DOMAIN = "be/src/modules/domain"
const VENDORS = [
    {
        id: "sepay",
        actions: "sepay-action.policy.ts",
        list: "SEPAY_ACTIONS",
        seedFile: "sepay-seed.policy.ts",
        seed: "sepaySeed",
        count: 1,
    },
    {
        id: "meta",
        actions: "actions.policy.ts",
        list: "META_ACTIONS",
        seedFile: "seed.policy.ts",
        seed: "metaSeed",
        count: 14,
    },
    {
        id: "google",
        actions: "google-action.policy.ts",
        list: "GOOGLE_ACTIONS",
        seedFile: "google-seed.policy.ts",
        seed: "googleSeed",
        count: 9,
    },
    {
        id: "tiktok",
        actions: "tiktok-action.policy.ts",
        list: "TIKTOK_ACTIONS",
        seedFile: "tiktok-seed.policy.ts",
        seed: "tiktokSeed",
        count: 4,
    },
    {
        id: "zalo",
        actions: "zalo-action.policy.ts",
        list: "ZALO_ACTIONS",
        seedFile: "zalo-seed.policy.ts",
        seed: "zaloSeed",
        count: 8,
    },
    {
        id: "telegram",
        actions: "telegram-action.policy.ts",
        list: "TELEGRAM_ACTIONS",
        seedFile: "telegram-seed.policy.ts",
        seed: "telegramSeed",
        count: 6,
    },
    {
        id: "agoda",
        actions: "agoda-action.policy.ts",
        list: "AGODA_ACTIONS",
        seedFile: "agoda-seed.policy.ts",
        seed: "agodaSeed",
        count: 5,
    },
    {
        id: "misa",
        actions: "misa-action.policy.ts",
        list: "MISA_ACTIONS",
        seedFile: "misa-seed.policy.ts",
        seed: "misaSeed",
        count: 13,
    },
    {
        id: "kiotviet",
        actions: "kiotviet-action.policy.ts",
        list: "KIOTVIET_ACTIONS",
        seedFile: "kiotviet-seed.policy.ts",
        seed: "kiotvietSeed",
        count: 9,
    },
    {
        id: "haravan",
        actions: "haravan-action.policy.ts",
        list: "HARAVAN_ACTIONS",
        seedFile: "haravan-seed.policy.ts",
        seed: "haravanSeed",
        count: 11,
    },
    {
        id: "sapo",
        actions: "sapo-action.policy.ts",
        list: "SAPO_ACTIONS",
        seedFile: "sapo-seed.policy.ts",
        seed: "sapoSeed",
        count: 11,
    },
    {
        id: "dynamics365",
        actions: "dynamics365-action.policy.ts",
        list: "DYNAMICS_ACTIONS",
        seedFile: "dynamics365-seed.policy.ts",
        seed: "dynamicsSeed",
        count: 8,
    },
    {
        id: "trip",
        actions: "trip-action.policy.ts",
        list: "TRIP_ACTIONS",
        seedFile: "trip-seed.policy.ts",
        seed: "tripSeed",
        count: 8,
    },
    {
        id: "expedia",
        actions: "expedia-action.policy.ts",
        list: "EXPEDIA_ACTIONS",
        seedFile: "expedia-seed.policy.ts",
        seed: "expediaSeed",
        count: 11,
    },
    {
        id: "traveloka",
        actions: "traveloka-action.policy.ts",
        list: "TRAVELOKA_ACTIONS",
        seedFile: "traveloka-seed.policy.ts",
        seed: "travelokaSeed",
        count: 5,
    },
    {
        id: "booking",
        actions: "booking-action.policy.ts",
        list: "BOOKING_ACTIONS",
        seedFile: "booking-seed.policy.ts",
        seed: "bookingSeed",
        count: 9,
    },
]

await test("every vendor of the back end a person can act at stands in the list above", () => {
    // the vendors that publish no API only keep a pair of keys: nothing can be done there
    const folders = readdirSync(path.join(ROOT, DOMAIN)).filter(
        (folder) =>
            folder !== "key-vendors" &&
            readdirSync(path.join(ROOT, DOMAIN, folder)).some((file) => /(^|-)vendor\.policy\.ts$/.test(file)),
    )
    assert.deepEqual(folders.toSorted(), VENDORS.map((vendor) => vendor.id).toSorted())
})

const { SAMPLE_SHOP } = await load("be/src/modules/platform/simulation/shop.policy.ts")
/** What the built-in shop starts with. */
const OPENING = { shop: SAMPLE_SHOP, part: "", content: "sample" }

const emitted = new Set<string>()
const contextOf = (state: unknown, vendor: string, webhookUrl = "http://app.example.test/webhook") => {
    const numbers = new Map<string, number>()
    let sent = 0
    return {
        connection: SAMPLE_SHOP.id,
        shop: SAMPLE_SHOP,
        pictureUrl: (id: string) => `http://127.0.0.1:4999/_pictures/${id}`,
        state,
        settings: { webhookUrl, values: { privacyMode: "true" } },
        profiles: PROFILES,
        origin: "http://127.0.0.1:4999",
        now: () => new Date(NOW),
        realNow: () => new Date(NOW),
        randomHex: (length: number) => "a1b2c3d4".repeat(Math.ceil(length / 8)).slice(0, length),
        nextNumber: (sequence: string, first: number) => {
            const next = (numbers.get(sequence) ?? first) + 1
            numbers.set(sequence, next)
            return next
        },
        emit: (delivery: { type: string }) => {
            emitted.add(`${vendor}.${delivery.type}`)
            return `delivery-${(sent += 1)}`
        },
        probe: async () => null,
        screenUrl: (screen: string) => `http://127.0.0.1:4900${screen}`,
        after: () => undefined,
        wake: () => undefined,
    }
}

const real = new Map<string, { action: RealAction; form: Action; seed: () => Record<string, unknown> }>()
for (const vendor of VENDORS) {
    const actions: ReadonlyArray<RealAction> = (await load(`${DOMAIN}/${vendor.id}/${vendor.actions}`))[vendor.list]
    const seed = (await load(`${DOMAIN}/${vendor.id}/${vendor.seedFile}`))[vendor.seed]
    await test(`${vendor.id}: every action is known here`, () => assert.equal(actions.length, vendor.count))
    for (const action of actions)
        real.set(`${vendor.id}.${action.name}`, {
            action,
            form: {
                id: `${vendor.id}.${action.name}`,
                vendor: vendor.id,
                path: `/_sim/${vendor.id}/${action.name}`,
                // as ControlViewService writes it into GET /_sim/actions, through JSON as the browser reads it
                input: JSON.parse(JSON.stringify(action.input.toJSONSchema({ io: "input" }))),
                example: action.example,
            },
            seed: () => seed(new Date(NOW), OPENING),
        })
}

/** Fills the opened form with `changes` in their order and gives back the request, refusing a form that has a problem. */
const fill = (id: string, state: unknown, changes: Values = {}, profileId = "p-an") => {
    const entry = real.get(id)
    assert.ok(entry, `there is no action ${id}`)
    const fields = fieldsOf(entry.form)
    const start = startOn(state, profileId)
    const values = Object.entries(changes).reduce<Values>(
        (now, [name, value]) => changedValues(fields, now, { name, value }, start),
        firstValues(entry.form, fields, start),
    )
    return { values, body: bodyOf(fields, values), problems: problemsOf(entry.form, values, state) }
}

/** Runs the request of a form at the vendor: both its schema and the action itself must take it. */
const accept = async (id: string, state: Record<string, unknown>, changes: Values = {}, profileId = "p-an") => {
    const entry = real.get(id)
    assert.ok(entry, `there is no action ${id}`)
    const filled = fill(id, state, changes, profileId)
    assert.deepEqual(filled.problems, {}, `${id} opens with a problem`)
    const read = entry.action.input.safeParse(filled.body)
    assert.ok("success" in read && read.success === true, `${id} refuses ${JSON.stringify(filled.body)}`)
    // a sample stands in for an app, so it is taken only while there is none
    const address = entry.action.name.startsWith("sample-") ? "" : undefined
    const outcome = await entry.action.run(filled.body, contextOf(state, entry.form.vendor, address))
    return { ...filled, outcome }
}

const seedOf = (id: string): Record<string, unknown> => {
    const entry = real.get(id)
    assert.ok(entry, `there is no action ${id}`)
    return entry.seed()
}

/** A sign-in page the app opened, in the shape the vendors keep it. */
const signInRequest = (id: string, scopes: ReadonlyArray<string>) => ({
    id,
    clientId: "client",
    clientKey: "client",
    appId: "app",
    redirectUri: "http://app.example.test/callback",
    state: "s-1",
    scopes,
    offline: true,
    codeChallenge: null,
    at: NOW,
})

/** Nothing the app made yet, whatever a fresh simulator already holds. */
const EMPTY_LISTS = { signInRequests: [], publishes: [], grants: [], templateMessages: [], requests: [] }

const NEEDS_THE_APP = new Set([
    "meta.sign-in",
    "google.sign-in",
    "haravan.sign-in",
    "sapo.sign-in",
    "tiktok.sign-in",
    "tiktok.publish-finish",
    "tiktok.revoke",
    "zalo.sign-in",
    "zalo.template-delivered",
    "zalo.press",
    "zalo.share-info",
    "booking.flag-phishing",
    "misa.book",
    "misa.fail-booking",
    "misa.unbook",
])

/** Who does an action that only some of the sample people can do: a review is deleted by the customer who left it, and only a
 * review that is there is answered. */
const DONE_BY: ReadonlyMap<string, string> = new Map([
    ["google.reviews-delete", "p-binh"],
    ["google.sample-answer", "p-binh"],
])
/** What the property has done before an action can be: a reply is let through once it is written. */
const repliedReviews = (state: Record<string, unknown>): Record<string, unknown> => {
    const reviews = state.reviews as ReadonlyArray<object>
    const reply = { text: "Thank you", at: NOW, isApproved: false }
    return { ...state, reviews: reviews.map((review) => ({ ...review, reply })) }
}
/** What is there once a guest did one thing at the vendor: the action's own run, on the state it is given. */
const afterwards =
    (id: string, keep: (state: Record<string, unknown>) => object = (state) => state) =>
    async (state: Record<string, unknown>): Promise<Record<string, unknown>> => {
        await real.get(id)?.action.run(fill(id, state).body, contextOf(state, id.split(".")[0] ?? ""))
        return { ...state, ...keep(state) }
    }
/** Only the bookings nobody at the hotel has answered. */
const unanswered = ({ bookings }: Record<string, unknown>): object => ({
    bookings: (bookings as ReadonlyArray<{ readonly status: string }>).filter(({ status }) => status === "Pending"),
})
/** What the person has done before a refund: it gives back the money of a paid order. */
const paidOrders = (state: Record<string, unknown>): Record<string, unknown> => {
    const orders = state.orders as ReadonlyArray<object>
    return { ...state, orders: orders.map((order) => ({ ...order, financial_status: "paid" })) }
}
type Before = (state: Record<string, unknown>) => Record<string, unknown> | Promise<Record<string, unknown>>
const BEFORE: ReadonlyMap<string, Before> = new Map<string, Before>([
    ["booking.approve-reply", repliedReviews],
    ["trip.confirm", afterwards("trip.book", unanswered)],
    ["trip.reject", afterwards("trip.book", unanswered)],
    ["trip.close-chat", afterwards("trip.messages")],
    ["traveloka.change", afterwards("traveloka.book")],
    ["traveloka.cancel", afterwards("traveloka.book")],
    ["traveloka.repeat", afterwards("traveloka.book")],
    ["haravan.refund", paidOrders],
    ["sapo.refund", paidOrders],
])
for (const [id, entry] of real) {
    await test(`${id}: every id field offers what the vendor holds, and no example sentence is ever filled in`, () => {
        const fields = fieldsOf(entry.form)
        const state = entry.seed()
        const { values } = fill(id, state)
        for (const field of fields.filter((each) => each.source !== "")) {
            const offered = optionsOf(field, fields, values, startOn(state)).map((each) => each.value)
            const chosen = values[field.name] ?? ""
            for (const each of typeof chosen === "string" ? [chosen].filter((one) => one !== "") : chosen)
                assert.ok(offered.includes(each), `${field.name} holds ${each}, which is not offered`)
        }
        assert.ok(!JSON.stringify(values).includes("the id of"), JSON.stringify(values))
    })
    await test(
        NEEDS_THE_APP.has(id)
            ? `${id}: says there is nothing to choose before the app did its part`
            : `${id}: the form as it opens is accepted by the vendor`,
        async () => {
            if (NEEDS_THE_APP.has(id))
                assert.ok(
                    Object.values(fill(id, { ...entry.seed(), ...EMPTY_LISTS }).problems).includes("nothingToChoose"),
                )
            else await accept(id, (await BEFORE.get(id)?.(entry.seed())) ?? entry.seed(), {}, DONE_BY.get(id))
        },
    )
}

// 3. What each vendor asks for beyond its schema.
await test("sepay.transfers: a whole amount as a number, the account by its id, money out when chosen", async () => {
    const { body } = await accept("sepay.transfers", seedOf("sepay.transfers"), { amount: "250000", direction: "out" })
    assert.equal(body.amount, 250_000)
    assert.equal(body.direction, "out")
    assert.equal(typeof body.accountId, "string")
    await accept("sepay.transfers", seedOf("sepay.transfers"), { content: "" })
    assert.deepEqual(fill("sepay.transfers", seedOf("sepay.transfers"), { amount: "0" }).problems, {
        amount: "tooSmall",
    })
})
await test("meta.messages: words are needed without a picture and free beside one", async () => {
    const state = seedOf("meta.messages")
    assert.deepEqual(fill("meta.messages", state, { text: " " }).problems, { text: "required" })
    const { body } = await accept("meta.messages", state, { text: "", image: "true", platform: "instagram" })
    assert.deepEqual([body.image, body.platform, "text" in body], [true, "instagram", false])
})
await test("meta.comments: another post offers its own comments, and choosing one never writes over the words", async () => {
    const state = seedOf("meta.comments")
    const entry = real.get("meta.comments")
    assert.ok(entry)
    const fields = fieldsOf(entry.form)
    const postField = fields.find((field) => field.name === "postId")
    const parentField = fields.find((field) => field.name === "parentId")
    assert.ok(postField && parentField)
    for (const post of optionsOf(postField, fields, {}, startOn(state))) {
        assert.equal(post.item.status, "published")
        const { values } = await accept("meta.comments", state, { message: "Mau do con khong?", postId: post.value })
        assert.equal(values.message, "Mau do con khong?")
        const own = Array.isArray(post.item.comments) ? post.item.comments.map((each) => each.id) : []
        const offered = optionsOf(parentField, fields, values, startOn(state)).map((each) => each.value)
        assert.ok(offered.every((each) => own.includes(each)))
    }
})
await test("meta.comments-edit: opens on the words of the chosen comment", () => {
    const state = seedOf("meta.comments-edit")
    const entry = real.get("meta.comments-edit")
    assert.ok(entry)
    const fields = fieldsOf(entry.form)
    const field = fields.find((each) => each.name === "commentId")
    assert.ok(field)
    const last = optionsOf(field, fields, {}, startOn(state)).at(-1)
    assert.ok(last)
    assert.equal(fill("meta.comments-edit", state, { commentId: last.value }).values.message, last.item.message)
})
await test("meta.sign-in: no Page ticked is sent as none; a request without permissions blocks nothing", () => {
    const state = { ...seedOf("meta.sign-in"), signInRequests: [signInRequest("r-1", ["pages_messaging", "email"])] }
    const { body, problems } = fill("meta.sign-in", state, { pageIds: [], scopes: ["email"] })
    assert.deepEqual(problems, {})
    assert.deepEqual([body.pageIds, body.scopes, body.allow, body.profileId], [[], ["email"], true, "p-an"])
    const bare = fill("meta.sign-in", { ...state, signInRequests: [signInRequest("r-2", [])] })
    assert.deepEqual([bare.problems, "scopes" in bare.body], [{}, false])
})
for (const id of ["meta.sign-in", "google.sign-in", "tiktok.sign-in", "zalo.sign-in"]) {
    await test(`${id}: a refusal names the request and nothing of the person`, () => {
        const state = { ...seedOf(id), signInRequests: [signInRequest("r-1", ["a", "b"])] }
        assert.deepEqual(fill(id, state, { allow: "false" }).body, { requestId: "r-1", allow: false })
    })
    await test(`${id}: another request brings its own permissions, a request that left is dropped`, () => {
        const requests = [signInRequest("r-1", ["a", "b"]), signInRequest("r-2", ["c"])]
        const state = { ...seedOf(id), signInRequests: requests }
        const { values } = fill(id, state, { requestId: "r-2" })
        if ("scopes" in values) assert.deepEqual(values.scopes, ["c"])
        const entry = real.get(id)
        assert.ok(entry)
        const left = settledValues(fieldsOf(entry.form), values, startOn({ ...state, signInRequests: [requests[0]] }))
        assert.equal(left.requestId, "r-1")
        if ("scopes" in left) assert.deepEqual(left.scopes, ["a", "b"])
    })
}
for (const id of ["google.sign-in", "tiktok.sign-in", "zalo.sign-in"]) {
    await test(`${id}: an allowed request is accepted by the vendor`, async () => {
        const state = { ...seedOf(id), signInRequests: [signInRequest("r-1", ["user.info.basic", "video.list"])] }
        const { outcome } = await accept(id, state)
        assert.ok(JSON.stringify(outcome).includes("http://app.example.test/callback"))
    })
}
await test("google.sign-in: allowing without one permission is stopped here", () => {
    const state = { ...seedOf("google.sign-in"), signInRequests: [signInRequest("r-1", ["openid"])] }
    assert.deepEqual(fill("google.sign-in", state, { scopes: [] }).problems, { scopes: "required" })
})
await test("google.events: a new event lies ahead of the simulated time, in Vietnam time", async () => {
    const { values, body } = await accept("google.events", seedOf("google.events"))
    assert.deepEqual([values.start, values.end], ["19/01/2026 10:00", "19/01/2026 11:00"])
    assert.deepEqual([body.start, body.end], ["2026-01-19T03:00:00.000Z", "2026-01-19T04:00:00.000Z"])
    assert.ok(!("eventId" in body))
})
await test("google.events: refuses an end before its start, a day beside an instant, and a new event without times", () => {
    const state = seedOf("google.events")
    const problems = (changes: Values) => fill("google.events", state, changes).problems
    assert.deepEqual(problems({ end: "19/01/2026 09:00" }), { end: "endBeforeStart" })
    assert.deepEqual(problems({ end: "20/01/2026" }), { end: "mixedTimes" })
    assert.deepEqual(problems({ start: "", end: "" }), { start: "required", end: "required" })
})
await test("google.events: takes whole days", async () => {
    const days = { start: "20/01/2026", end: "21/01/2026" }
    const { body } = await accept("google.events", seedOf("google.events"), days)
    assert.deepEqual([body.start, body.end], ["2026-01-20", "2026-01-21"])
})
await test("google.events: an existing event fills the form; another calendar lets go of it", async () => {
    const state = seedOf("google.events")
    const { values } = await accept("google.events", state, {
        calendarId: "an@example.test",
        eventId: "seedconsultation",
    })
    const entry = real.get("google.events")
    assert.ok(entry)
    const fields = fieldsOf(entry.form)
    const [calendars, events] = ["calendarId", "eventId"].map((name) => fields.find((field) => field.name === name))
    assert.ok(calendars && events)
    const seeded = optionsOf(events, fields, values, startOn(state)).find((each) => each.value === "seedconsultation")
    assert.equal(values.summary, seeded?.item.summary)
    const other = optionsOf(calendars, fields, values, startOn(state)).find((each) => each.value !== "an@example.test")
    assert.ok(other, "the seed holds one calendar only")
    const moved = changedValues(fields, values, { name: "calendarId", value: other.value }, startOn(state))
    assert.equal(moved.eventId, "")
})
await test("google.events-delete: a deleted event is offered no more", async () => {
    const state = seedOf("google.events-delete")
    const { body } = await accept("google.events-delete", state)
    const entry = real.get("google.events-delete")
    assert.ok(entry)
    const fields = fieldsOf(entry.form)
    const field = fields.find((each) => each.name === "eventId")
    assert.ok(field)
    const offered = optionsOf(field, fields, { calendarId: body.calendarId as string }, startOn(state))
    assert.ok(!offered.some((each) => each.value === body.eventId))
})
await test("google.cells: row 0 and an empty cell are sent as they are", async () => {
    const { body } = await accept("google.cells", seedOf("google.cells"), { row: "0", column: "0", value: "" })
    assert.deepEqual([body.row, body.column, body.value], [0, 0, ""])
})
await test("google.files-delete: a file in the trash is not offered", () => {
    const entry = real.get("google.files-delete")
    assert.ok(entry)
    const fields = fieldsOf(entry.form)
    const [field] = fields
    assert.ok(field)
    const state = {
        files: [
            { id: "f-1", name: "a", trashed: true },
            { id: "f-2", name: "b", trashed: false },
        ],
    }
    assert.deepEqual(
        optionsOf(field, fields, {}, startOn(state)).map((each) => each.value),
        ["f-2"],
    )
})
await test("tiktok.publish-finish: open publishes only; no reason completes, a reason fails", () => {
    const publishes = [
        { id: "v-1", title: "a", status: "PUBLISH_COMPLETE" },
        { id: "v-2", title: "b", status: "PROCESSING_UPLOAD" },
    ]
    const state = { ...seedOf("tiktok.publish-finish"), publishes }
    assert.deepEqual(fill("tiktok.publish-finish", state).body, { publishId: "v-2" })
    const reason = fieldsOf(real.get("tiktok.publish-finish")?.form ?? kinds({}))[1]?.choices[0] ?? ""
    assert.notEqual(reason, "")
    assert.deepEqual(fill("tiktok.publish-finish", state, { failReason: reason }).body.failReason, reason)
})
await test("tiktok.revoke: offers the people who connected the app", () => {
    const state = { ...seedOf("tiktok.revoke"), grants: [{ profileId: "p-binh" }, { profileId: "p-binh" }] }
    assert.deepEqual(fill("tiktok.revoke", state).body, { profileId: "p-binh" })
})
await test("zalo.messages: each kind of message is accepted; only a text needs words", async () => {
    for (const kind of ["text", "image", "file", "location"])
        await accept("zalo.messages", seedOf("zalo.messages"), { kind })
    await accept("zalo.messages", seedOf("zalo.messages"), { text: "", kind: "sticker" })
    assert.deepEqual(fill("zalo.messages", seedOf("zalo.messages"), { text: "" }).problems, { text: "required" })
    assert.ok(!("text" in fill("zalo.messages", seedOf("zalo.messages"), { kind: "location" }).body))
})
await test("zalo.follow: unfollowing is sent as false, by the person played", async () => {
    const { body } = await accept("zalo.follow", seedOf("zalo.follow"), { following: "false" }, "p-binh")
    assert.deepEqual(body, { profileId: "p-binh", following: false })
})
await test("zalo.template-delivered: a message that already arrived is not offered", () => {
    const templateMessages = [
        { id: "t-1", text: "a", deliveredAt: NOW },
        { id: "t-2", text: "b", deliveredAt: null },
    ]
    const state = { ...seedOf("zalo.template-delivered"), templateMessages }
    assert.deepEqual(fill("zalo.template-delivered", state).body, { messageId: "t-2" })
})

await test("zalo.press and zalo.share-info: a person is offered only what the account sent to them and can still answer", async () => {
    const button = (id: string, type: string) => ({ id, title: id, type, data: "gia", note: null })
    const message = (id: string, kind: string, more: object) => ({ id, from: "oa", kind, text: id, at: NOW, ...more })
    const chat = (profileId: string, messages: ReadonlyArray<object>) => ({ profileId, following: true, messages })
    const conversations = [
        chat("p-binh", [
            message("m-0", "text", { buttons: [button("m-0.0", "oa.query.show")] }),
            message("m-1", "request", { answeredAt: null }),
        ]),
        chat("p-an", [
            message("m-2", "text", { buttons: [button("m-2.0", "oa.open.url"), button("m-2.1", "oa.query.hide")] }),
            message("m-3", "request", { answeredAt: NOW }),
            message("m-4", "request", { answeredAt: null }),
        ]),
    ]
    const state = { ...seedOf("zalo.press"), conversations }
    assert.equal(fill("zalo.press", state).body.buttonId, "m-2.1")
    assert.equal(fill("zalo.share-info", state).values.messageId, "m-4")
})

await test("telegram.messages: a group or the private chat of the person, whose messages alone can be answered", async () => {
    const id = "telegram.messages"
    const entry = real.get(id)
    assert.ok(entry)
    const state = seedOf(id)
    const fields = fieldsOf(entry.form)
    const offered = (name: string, values: Values) => {
        const field = fields.find((each) => each.name === name)
        assert.ok(field)
        return optionsOf(field, fields, values, startOn(state)).map((each) => each.value)
    }
    const [group = ""] = offered("chatId", {})
    assert.deepEqual([offered("chatId", {}).length, group.startsWith("-")], [1, true])
    const own = offered("replyToId", { profileId: "p-an", chatId: "" })
    const inGroup = offered("replyToId", { profileId: "p-an", chatId: group })
    assert.ok(own.length > 0 && inGroup.length > 0 && !own.some((each) => inGroup.includes(each)))
    assert.deepEqual(offered("replyToId", { profileId: "p-chi", chatId: "" }), [])
    await accept(id, state, { replyToId: own[0] ?? "" })
    await accept(id, seedOf(id), { chatId: group, replyToId: inGroup[0] ?? "" })
    await accept(id, seedOf(id), { text: "", image: "true" })
    assert.deepEqual(fill(id, state, { text: "" }).problems, { text: "required" })
})
await test("telegram.press: only the buttons that tell the bot something are offered", () => {
    const button = (id: string, kind: string) => ({ id, text: id, kind, value: "v" })
    const chat = (id: string, botStatus: string, buttons: ReadonlyArray<object>) => ({
        id,
        botStatus,
        messages: [{ id: "1", buttons }],
    })
    const chats = [
        chat("1", "kicked", [button("1.0.0", "callback")]),
        chat("2", "member", [button("2.0.0", "url"), button("2.0.1", "callback")]),
    ]
    assert.deepEqual(fill("telegram.press", { bots: [{ id: "bot-1", chats }] }).body.buttonId, "2.0.1")
})
// Why an action made no webhook, asked of the vendors' real actions: each reason has its words in both languages.
/** Sends one form and names the reason, with what the reader is told to call. */
const silence = async (id: string, change: (state: Record<string, unknown>) => object, changes: Values = {}) => {
    const { webhookUrl = "http://app.example.test/hook", ...state } = {
        ...seedOf(id),
        ...change(seedOf(id)),
    } as Record<string, unknown>
    const before = structuredClone(state)
    const { body, outcome } = await accept(id, state, changes)
    const vendor = id.split(".")[0] ?? ""
    const done = { vendor, actionId: id, body, state: before, webhookUrl: String(webhookUrl) }
    assert.deepEqual((outcome as { deliveryIds: unknown }).deliveryIds, [], `${id} made a webhook`)
    const { reason, values } = form.silenceOf({ ...done, outcome: outcome as { deliveryIds: ReadonlyArray<string> } })
    for (const language of ["vi", "en"]) {
        const text = silentWords(language, reason)
        assert.ok(text !== undefined, `${language} has no words for ${reason}`)
        const named = [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? "")
        for (const name of named) assert.ok((values[name] ?? "") !== "", `${reason} does not say its ${name}`)
    }
    return { reason, values }
}
const silentWords = (language: string, reason: string): string | undefined => {
    const file = path.join(ROOT, `fe/apps/web/src/modules/i18n/messages/${language}.json`)
    const silent: unknown = JSON.parse(readFileSync(file, "utf8")).workbench.outcome.silent
    const found = reason
        .split(".")
        .reduce<unknown>((at, key) => (at as Record<string, unknown> | undefined)?.[key], silent)
    return typeof found === "string" ? found : undefined
}
const PAGE = "100900000000001"
const unsubscribed = (state: Record<string, unknown>) => ({
    pages: (state.pages as Array<object>).map((page) => ({ ...page, subscribedFields: [] })),
})
for (const [id, field] of [
    ["meta.messages", "messages"],
    ["meta.comments", "feed"],
    ["meta.comments-edit", "feed"],
    ["meta.comments-delete", "feed"],
    ["meta.comments-reply", "feed"],
    ["meta.comments-hide", "feed"],
    ["meta.posts", "feed"],
    ["meta.leads", "leadgen"],
] as const) {
    await test(`${id}: a Page without a subscription names the call and the field`, async () => {
        const said = await silence(id, unsubscribed)
        assert.deepEqual(said, { reason: "meta.unsubscribed", values: { page: PAGE, field } })
    })
}
await test("meta: what Meta never reports is not blamed on the app", async () => {
    assert.equal((await silence("meta.block", unsubscribed)).reason, "meta.never")
    assert.equal((await silence("meta.posts", unsubscribed, { platform: "instagram" })).reason, "meta.instagram")
})
await test("google: an app that watches nothing is told which watch to call", async () => {
    const said = await silence("google.events", () => ({}))
    assert.deepEqual(said, { reason: "google.events", values: { calendar: "an@example.test" } })
    for (const id of ["google.cells", "google.files", "google.files-delete"])
        assert.equal((await silence(id, () => ({}))).reason, "google.drive")
})
await test("tiktok.publish-finish: a video that lands in the inbox is posted by the same action", async () => {
    const waiting = { id: "v-1", title: "a", kind: "inbox", source: "PULL_FROM_URL", profileId: "p-an" }
    const publishes = (status: string) => () => ({ publishes: [{ ...waiting, status }], accounts: [], videos: [] })
    const said = await silence("tiktok.publish-finish", publishes("PROCESSING_DOWNLOAD"))
    assert.equal(said.reason, "tiktok.inbox")
    const state = { ...seedOf("tiktok.publish-finish"), ...publishes("SEND_TO_USER_INBOX")() }
    const { outcome } = await accept("tiktok.publish-finish", state)
    assert.equal((outcome as { deliveryIds: ReadonlyArray<string> }).deliveryIds.length, 1)
})
await test("zalo.follow: a customer already in that state changed nothing", async () => {
    const said = await silence("zalo.follow", () => ({}), { following: "true" })
    assert.equal(said.reason, "zalo.follow")
})
await test("a sample answer is said to be one, whatever the address is", () => {
    for (const webhookUrl of ["", "http://app.example.test/webhook"]) {
        const outcome = { deliveryIds: [], result: {} }
        const done = { vendor: "zalo", actionId: "zalo.sample-answer", body: {}, state: {}, webhookUrl, outcome }
        const { reason } = form.silenceOf(done)
        assert.equal(reason, "sample")
        for (const language of ["vi", "en"]) assert.ok(silentWords(language, reason), reason)
    }
})
await test("zalo.read: a chat without a new message says so", async () => {
    assert.equal((await silence("zalo.read", () => ({ conversations: [] }))).reason, "zalo.read")
})
await test("telegram: what the bot is not told says why", async () => {
    const inGroup = { chatId: fill("telegram.membership", seedOf("telegram.membership")).values.groupId ?? "" }
    assert.equal((await silence("telegram.messages", () => ({}), inGroup)).reason, "skipped.privacy")
    assert.equal((await silence("telegram.membership", () => ({}))).reason, "skipped.unchanged")
    for (const skipped of ["queued", "absent", "filtered"]) {
        const outcome = { deliveryIds: [], result: { skipped } }
        const done = { vendor: "telegram", actionId: "telegram.messages", body: {}, state: {}, webhookUrl: "" }
        const { reason } = form.silenceOf({ ...done, outcome })
        for (const language of ["vi", "en"]) assert.ok(silentWords(language, reason), reason)
    }
})
await test("an empty address is the reason at each vendor that sends to the settings, and SePay's own reasons stay", () => {
    const done = { body: {}, state: {}, webhookUrl: "" }
    for (const actionId of ["sepay.transfers", "meta.messages", "tiktok.revoke", "zalo.messages"]) {
        const outcome = { deliveryIds: [], result: { skipped: "no-address" } }
        const vendor = actionId.split(".")[0] ?? ""
        assert.equal(form.silenceOf({ ...done, vendor, actionId, outcome }).reason, "noAddress")
    }
    for (const skipped of ["event-type", "no-code"]) {
        const outcome = { deliveryIds: [], result: { skipped } }
        const { reason } = form.silenceOf({ ...done, vendor: "sepay", actionId: "sepay.transfers", outcome })
        assert.equal(reason, `skipped.${skipped}`)
        for (const language of ["vi", "en"]) assert.ok(silentWords(language, reason))
    }
    for (const language of ["vi", "en"]) assert.ok(silentWords(language, "noAddress"))
})

// 4. A webhook as the reader sees it.
const { laidOutBody, factsOf }: typeof import("../../../fe/apps/web/src/modules/webhook-text/index.ts") = await load(
    "fe/apps/web/src/modules/webhook-text/index.ts",
)
await test("body: escaped letters stay escaped, only blanks are added, and it still reads as the same value", () => {
    const escaped = String.raw`{"entry":[{"id":"1","messaging":[{"message":{"text":"Shop c\u00f2n \"\u00e1o\", {size}: M?"}}]}],"none":[],"empty":{},"n":-1.5e3,"b":null}`
    const shown = laidOutBody(escaped)
    assert.ok(shown.includes(String.raw`"Shop c\u00f2n \"\u00e1o\", {size}: M?"`), shown)
    assert.deepEqual(JSON.parse(shown), JSON.parse(escaped))
    assert.equal(shown.replaceAll(/\n */g, "").replaceAll('": ', '":'), escaped)
    assert.ok(shown.includes('"none": []') && shown.includes('"empty": {}'), shown)
})
await test("body: what is not JSON, cut short or empty comes back as it is", () => {
    for (const body of ["", "OK", '{"a": 1, "b', "<p>x</p>", '"one"']) assert.equal(laidOutBody(body), body)
})
await test("facts: read from what was sent, empty when it does not say", () => {
    const pressed = factsOf('{"callback_query":{"from":{"first_name":"An"},"data":"menu"}}', {})
    const pictured = factsOf('{"message":{"from":{"first_name":"An"},"caption":"Ao nay"}}', {})
    assert.deepEqual([pressed.personName, pressed.text, pictured.text], ["An", "menu", "Ao nay"])
    const transfer = factsOf('{"transferAmount":250000,"content":"DH1042"}', {})
    assert.deepEqual([transfer.amount, transfer.text, transfer.personId], ["250000", "DH1042", ""])
    const comment =
        '{"entry":[{"changes":[{"field":"feed","value":{"item":"comment","verb":"add","message":"Con khong?","from":{"id":"7"}}}]}]}'
    assert.deepEqual([factsOf(comment, {}).change, factsOf(comment, {}).text], ["comment_add", "Con khong?"])
    const notice = factsOf("", {
        "x-goog-channel-id": "lich-hen",
        "x-goog-resource-uri": "https://www.googleapis.com/calendar/v3/calendars/an%40example.test/events?alt=json",
    })
    assert.deepEqual([notice.channel, notice.calendarId, notice.text], ["lich-hen", "an@example.test", ""])
    assert.equal(factsOf("not json", {}).text, "")
})

// 4. The words of the web app: nothing a person can press, fill in or read of a webhook goes without them.
type Words = { readonly [key: string]: string | Words }
const MESSAGES = "fe/apps/web/src/modules/i18n/messages"
const wordsIn = (language: string): Words =>
    JSON.parse(readFileSync(path.join(ROOT, MESSAGES, `${language}.json`), "utf8")).workbench
const languages = new Map(["vi", "en"].map((each) => [each, wordsIn(each)] as const))
const wordAt = (words: Words, keys: ReadonlyArray<string>): string | Words | undefined =>
    keys.reduce<string | Words | undefined>((at, key) => (typeof at === "object" ? at[key] : undefined), words)
const pathsIn = (words: Words, prefix = ""): ReadonlyArray<string> =>
    Object.entries(words).flatMap(([key, value]) =>
        typeof value === "string" ? [`${prefix}${key}`] : pathsIn(value, `${prefix}${key}.`),
    )
await test("words: both languages have the same ones, none empty", () => {
    const [vi, en] = [languages.get("vi") ?? {}, languages.get("en") ?? {}]
    assert.deepEqual(pathsIn(vi).toSorted(), pathsIn(en).toSorted())
    for (const words of [vi, en])
        for (const each of pathsIn(words)) assert.notEqual(wordAt(words, each.split(".")), "", each)
})
for (const [language, words] of languages) {
    await test(`words ${language}: every action, field and fixed choice of the vendors`, () => {
        const missing = [...real].flatMap(([id, { form: action }]) => {
            const [vendor = "", name = ""] = id.split(".")
            const own = ["actions", vendor, name]
            const has = (rest: ReadonlyArray<string>) =>
                [
                    [...own, "fields", ...rest],
                    ["fields", ...rest],
                ].some((keys) => typeof wordAt(words, keys) === "string")
            const fields = fieldsOf(action).flatMap((field) => [
                ...(has([field.name, "label"]) || field.name === "platform" ? [] : [`${id}.${field.name}`]),
                ...field.choices
                    // why TikTok refused a post is shown as the very code the app receives
                    .filter((choice) => field.name !== "failReason" && !has([field.name, "choices", choice]))
                    .map((choice) => `${id}.${field.name}.${choice}`),
            ])
            return typeof wordAt(words, [...own, "label"]) === "string" ? fields : [id, ...fields]
        })
        assert.deepEqual(missing, [])
    })
    await test(`words ${language}: every webhook the actions above made`, () => {
        assert.ok(emitted.size > 6, `only ${emitted.size} kinds were made`)
        const missing = [...emitted].filter((each) => {
            const [vendor = "", ...type] = each.split(".")
            return typeof wordAt(words, ["events", vendor, type.join("_"), "title"]) !== "string"
        })
        assert.deepEqual(missing, [])
    })
}

if (failures.length > 0) {
    process.stderr.write(`vendor-workbench: ${failures.length} failed, ${passed} passed\n${failures.join("\n")}\n`)
    process.exitCode = 1
} else process.stdout.write(`vendor-workbench: ${passed} passed\n`)
