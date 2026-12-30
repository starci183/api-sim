// Every value a vendor calls the account of a shop by has its own title and its own sentence for a wrong form, in every language:
// without one the setup page says the server's English sentence, and nothing else notices.
// Run: node ext/rules/project/account-words.mts
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import ts from "typescript"

const ROOT = path.resolve(import.meta.dirname, "../../..")
const DOMAIN = path.join(ROOT, "be/src/modules/domain")
const MESSAGES = path.join(ROOT, "fe/apps/web/src/modules/i18n/messages")

/** One value of an account: the vendor, and the name it is stored under. */
interface AccountKey {
    readonly vendor: string
    readonly key: string
}

const valueOf = (node: ts.ObjectLiteralExpression, name: string): ts.Expression | undefined =>
    node.properties
        .filter((property) => ts.isPropertyAssignment(property))
        .find((property) => property.name.getText() === name)?.initializer

/** Each constant of a file by its name. */
const constantsOf = (source: ts.SourceFile): ReadonlyMap<string, ts.Expression> =>
    new Map(
        source.statements
            .filter((statement) => ts.isVariableStatement(statement))
            .flatMap((statement) => statement.declarationList.declarations)
            .flatMap(({ name, initializer }) =>
                initializer === undefined ? [] : [[name.getText(), initializer] as const],
            ),
    )

/** The names in the `account.fields` of the vendors a folder declares, wherever in it the account stands; a list this cannot follow is an error, never nothing. */
const keysIn = (file: string, texts: ReadonlyArray<string>): ReadonlyArray<AccountKey> => {
    const constants = new Map(
        texts.flatMap((text) => [...constantsOf(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true))]),
    )
    const follow = (node: ts.Expression | undefined): ts.Expression | undefined =>
        node !== undefined && ts.isIdentifier(node) ? follow(constants.get(node.text)) : node
    return [...constants.values()].flatMap((vendor) => {
        if (!ts.isObjectLiteralExpression(vendor)) return []
        const [id, declared] = [valueOf(vendor, "id"), valueOf(vendor, "account")]
        if (id === undefined || declared === undefined || !ts.isStringLiteral(id)) return []
        const account = follow(declared)
        assert.ok(account !== undefined && ts.isObjectLiteralExpression(account), `${file}: the account cannot be read`)
        const fields = follow(valueOf(account, "fields"))
        if (fields === undefined && valueOf(account, "fields") === undefined) return []
        assert.ok(fields !== undefined && ts.isArrayLiteralExpression(fields), `${file}: account.fields cannot be read`)
        return fields.elements.map((element) => {
            const field = follow(element)
            const key = field !== undefined && ts.isObjectLiteralExpression(field) ? valueOf(field, "key") : undefined
            assert.ok(key !== undefined && ts.isStringLiteral(key), `${file}: a field of the account has no plain key`)
            return { vendor: id.text, key: key.text }
        })
    })
}

const SAMPLE = [
    'export const FIELDS = [{ key: "a" }, { key: "b" }]',
    'export const V = { id: "v", account: { shows: [], fields: FIELDS } }',
]
assert.deepEqual(keysIn("sample", SAMPLE), [
    { vendor: "v", key: "a" },
    { vendor: "v", key: "b" },
])
assert.throws(() => keysIn("sample", ['export const V = { id: "v", account: { fields: made() } }']))

const keys = readdirSync(DOMAIN).flatMap((folder) =>
    keysIn(
        folder,
        readdirSync(path.join(DOMAIN, folder))
            .filter((name) => /\.(?:policy|templates)\.ts$/.test(name))
            .map((name) => readFileSync(path.join(DOMAIN, folder, name), "utf8")),
    ),
)
assert.ok(keys.length > 0, "no vendor declares a value of an account: the place this check reads has moved")

const wordAt = (words: unknown, at: ReadonlyArray<string>): unknown =>
    at.reduce<unknown>(
        (part, key) => (typeof part === "object" && part !== null ? Reflect.get(part, key) : undefined),
        words,
    )

const missing = readdirSync(MESSAGES)
    .filter((file) => file.endsWith(".json"))
    .flatMap((file) => {
        const words: unknown = JSON.parse(readFileSync(path.join(MESSAGES, file), "utf8"))
        return keys
            .flatMap(({ vendor, key }) =>
                ["title", "refusal"].map((word) => ["workbench", "setup", "fields", vendor, key, word]),
            )
            .filter((at) => {
                const word = wordAt(words, at)
                return typeof word !== "string" || word.trim() === ""
            })
            .map((at) => `${file} has no ${at.join(".")}`)
    })
for (const each of missing) console.log(each)
console.log(`account-words: ${missing.length === 0 ? `${keys.length} passed` : `${missing.length} missing`}`)
process.exitCode = missing.length === 0 ? 0 : 1
