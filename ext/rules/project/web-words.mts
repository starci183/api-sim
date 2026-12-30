// A key that stands twice in a words file is no error to JSON: the second one wins without a word, and the page shows the raw
// keys that stood only in the first. Git's own merge of two lanes makes such a file.
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import ts from "typescript"

const ROOT = path.resolve(import.meta.dirname, "../../..")
const MESSAGES = path.join(ROOT, "fe/apps/web/src/modules/i18n/messages")

/** The paths of the keys that stand more than once in one object, at any depth. */
const twiceIn = (node: ts.Node, above: ReadonlyArray<string>): ReadonlyArray<string> => {
    if (!ts.isObjectLiteralExpression(node)) {
        const found: Array<string> = []
        ts.forEachChild(node, (child) => void found.push(...twiceIn(child, above)))
        return found
    }
    const pairs = node.properties.filter((property) => ts.isPropertyAssignment(property))
    const names = pairs.map(({ name }) => (ts.isStringLiteral(name) ? name.text : name.getText()))
    const twice = names.filter((name, at) => names.indexOf(name) !== at).map((name) => [...above, name].join("."))
    return [...twice, ...pairs.flatMap(({ initializer }, at) => twiceIn(initializer, [...above, names[at] ?? ""]))]
}

/** The same for the text of a file. */
const twiceInText = (name: string, text: string): ReadonlyArray<string> => twiceIn(ts.parseJsonText(name, text), [])

assert.deepEqual(twiceInText("two.json", '{"a": {"b": 1, "c": {}, "b": 2}, "d": {"b": 1}}'), ["a.b"])

const files = readdirSync(MESSAGES).filter((file) => file.endsWith(".json"))
assert.ok(files.length > 1, "no words file is found: the folder this check looks in is gone")
for (const file of files)
    assert.deepEqual(twiceInText(file, readFileSync(path.join(MESSAGES, file), "utf8")), [], `${file} has a key twice`)

console.log(`web-words: ${files.length} files passed`)
