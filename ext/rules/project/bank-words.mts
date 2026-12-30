// A bank's screen reads a word of its bank as `words.own.<name>`, and a name the bank's hook does not return draws nothing
// without a word of complaint. This follows every such read to the names it can take and finds each in the hooks.
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import ts from "typescript"

const WEB = path.resolve(import.meta.dirname, "../../../fe/apps/web/src")

/** The banks with words of their own, by the start of the names of their parts. */
const BANKS: Readonly<Record<string, string>> = {
    BankBidv: "Bidv",
    BankAcb: "Acb",
    BankMb: "Mb",
    BankVp: "Vp",
    BankTc: "Tc",
    BankTp: "Tp",
}

const parse = (name: string, text: string): ts.SourceFile =>
    ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true)

const all = (node: ts.Node): ReadonlyArray<ts.Node> => {
    const found: Array<ts.Node> = [node]
    ts.forEachChild(node, (child) => void found.push(...all(child)))
    return found
}

/** The names a hook returns under `words`. */
const namesOfHook = (bank: string): ReadonlySet<string> => {
    const file = path.join(WEB, "hooks/phone", `useBank${bank}OwnWords.ts`)
    const words = all(parse(file, readFileSync(file, "utf8")))
        .filter((node) => ts.isPropertyAssignment(node))
        .find((node) => node.name.getText() === "words")
    assert.ok(words !== undefined && ts.isObjectLiteralExpression(words.initializer), `${file} returns no words`)
    return new Set(words.initializer.properties.map((property) => (property.name as ts.Identifier).text))
}

/** An expression without what only groups it or says its type. */
const bare = (node: ts.Expression | undefined): ts.Expression | undefined =>
    node !== undefined &&
    (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node))
        ? bare(node.expression)
        : node

/** The array written where a table stands, or under the name of the constant it is declared as in the file. */
const tableOf = (file: ts.SourceFile, at: ts.Expression): ts.ArrayLiteralExpression | undefined => {
    const value = bare(at)
    if (value !== undefined && ts.isArrayLiteralExpression(value)) return value
    const declared = all(file)
        .filter((node) => ts.isVariableDeclaration(node))
        .find((node) => node.name.getText() === value?.getText())
    const made = bare(declared?.initializer)
    return made !== undefined && ts.isArrayLiteralExpression(made) ? made : undefined
}

/** The strings at one place of the rows of a table; nothing when a row does not say it in letters. */
const column = (table: ts.ArrayLiteralExpression, place: number): ReadonlyArray<string> | undefined => {
    const cells = table.elements.map((row) => (ts.isArrayLiteralExpression(row) ? row.elements[place] : row))
    return cells.every((cell) => cell !== undefined && ts.isStringLiteral(cell))
        ? cells.map((cell) => (cell as ts.StringLiteral).text)
        : undefined
}

/** The strings a name bound by `TABLE.map(([a, b]) => ...)` can take. */
const boundNames = (file: ts.SourceFile, at: ts.Node, name: string): ReadonlyArray<string> | undefined => {
    for (let node: ts.Node | undefined = at; node !== undefined; node = node.parent) {
        if (!ts.isArrowFunction(node) || !ts.isCallExpression(node.parent)) continue
        const [first] = node.parameters
        const call = node.parent.expression
        if (first === undefined || !ts.isPropertyAccessExpression(call)) continue
        const binding = first.name
        const place = ts.isArrayBindingPattern(binding)
            ? binding.elements.findIndex((element) => element.getText() === name)
            : binding.getText() === name
              ? 0
              : -1
        if (place < 0) continue
        const table = tableOf(file, call.expression)
        return table === undefined ? undefined : column(table, place)
    }
    return undefined
}

/** Every string a key can be; nothing when it cannot be followed. */
const namesOf = (file: ts.SourceFile, key: ts.Expression): ReadonlyArray<string> | undefined => {
    if (ts.isStringLiteralLike(key)) return [key.text]
    if (ts.isIdentifier(key)) return boundNames(file, key, key.text)
    if (ts.isConditionalExpression(key)) {
        const [yes, no] = [namesOf(file, key.whenTrue), namesOf(file, key.whenFalse)]
        return yes === undefined || no === undefined ? undefined : [...yes, ...no]
    }
    if (!ts.isTemplateExpression(key)) return undefined
    return key.templateSpans.reduce<ReadonlyArray<string> | undefined>(
        (heads, span) => {
            const parts = namesOf(file, span.expression)
            return parts === undefined
                ? undefined
                : heads?.flatMap((head) => parts.map((part) => `${head}${part}${span.literal.text}`))
        },
        [key.head.text],
    )
}

const isOwn = (node: ts.Node): boolean => ts.isPropertyAccessExpression(node) && node.name.text === "own"

/** The keys read from `own` in a file, each as the text that asks and the strings it can be. */
const reads = (file: ts.SourceFile) =>
    all(file).flatMap((node) => {
        if (ts.isPropertyAccessExpression(node) && isOwn(node.expression))
            return [{ asked: node.getText(), names: [node.name.text] }]
        if (ts.isElementAccessExpression(node) && isOwn(node.expression))
            return [{ asked: node.getText(), names: namesOf(file, node.argumentExpression) }]
        return []
    })

/** The tables of doors, whose first column the shared `BankDoors` looks up in the words of the bank that lists them. */
const doors = (file: ts.SourceFile): ReadonlyArray<string> =>
    all(file)
        .filter((node) => ts.isVariableDeclaration(node))
        .filter((node) => node.type?.getText().includes("BankDoor") === true)
        .flatMap((node) => {
            const table = tableOf(file, node.name as ts.Identifier)
            const names = table === undefined ? undefined : column(table, 0)
            assert.ok(names !== undefined, `${file.fileName}: ${node.name.getText()} does not say its words in letters`)
            return names
        })

/** The words shown at a side of the bar, each with the bank whose bar it is. */
const sides = (file: ts.SourceFile): ReadonlyArray<readonly [string, string]> => {
    const words = new Map(
        all(file)
            .filter((node) => ts.isVariableDeclaration(node))
            .flatMap((node) => {
                const word = /word: "(\w+)"/.exec(node.initializer?.getText() ?? "")?.[1]
                return word !== undefined && node.type?.getText() === "Side" ? [[node.name.getText(), word]] : []
            }) as ReadonlyArray<readonly [string, string]>,
    )
    return all(file)
        .filter((node) => ts.isPropertyAssignment(node) && ts.isArrayLiteralExpression(node.initializer))
        .flatMap((node) => {
            const { name, initializer } = node as ts.PropertyAssignment
            const bank = (name as ts.StringLiteral).text.split("-")[0] ?? ""
            return (initializer as ts.ArrayLiteralExpression).elements.flatMap((side) => {
                const word = words.get(side.getText())
                return word === undefined ? [] : [[bank, word] as const]
            })
        })
}

const sample = parse(
    "sample.tsx",
    'const T = [["a", 1]] as const\nT.map(([n]) => view.own[`bar_${n}`]); (["b"] as const).map((n) => view.own[n])',
)
assert.deepEqual(
    reads(sample).map((read) => read.names),
    [["bar_a"], ["b"]],
    "the check no longer follows a name through a table",
)

const hooks = new Map(Object.entries(BANKS).map(([prefix, bank]) => [prefix, namesOfHook(bank)]))
const missing: Array<string> = []
let seen = 0
for (const level of ["leaves", "branches", "composites", "blocks", "frames"]) {
    const home = path.join(WEB, "components", level)
    for (const entry of readdirSync(home, { recursive: true, encoding: "utf8" })) {
        if (!entry.endsWith(".tsx")) continue
        const part = entry.split(path.sep)[0] ?? ""
        const prefix = Object.keys(BANKS).find((start) => part.startsWith(start))
        const file = parse(entry, readFileSync(path.join(home, entry), "utf8"))
        if (part === "BankTopBar") {
            const ids: Readonly<Record<string, string>> = { vpbank: "BankVp" }
            for (const [bank, word] of sides(file)) {
                seen += 1
                if (hooks.get(ids[bank] ?? "")?.has(word) !== true)
                    missing.push(`${entry}: ${bank} has no word ${word}`)
            }
            continue
        }
        if (part === "BankDoors") continue
        const found = reads(file)
        const listed = doors(file)
        if (found.length + listed.length === 0) continue
        assert.ok(prefix !== undefined, `${level}/${entry} reads a bank's own word, and its name says no bank`)
        const has = hooks.get(prefix) as ReadonlySet<string>
        for (const { asked, names } of found) {
            if (names === undefined) missing.push(`${entry}: ${asked} cannot be followed to its names`)
            for (const name of names ?? []) if (!has.has(name)) missing.push(`${entry}: no word ${name} (${asked})`)
        }
        for (const name of listed) if (!has.has(name)) missing.push(`${entry}: no word ${name} in a table of doors`)
        seen += found.length + listed.length
    }
}
assert.ok(seen > 100, "almost no word is read: the folders this check looks in have moved")
assert.deepEqual(missing, [], "a screen asks for a word its bank does not have")

console.log(`bank-words: ${seen} reads passed`)
