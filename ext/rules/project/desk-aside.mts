// A job of a desk's row that somebody other than the reader's own app does (`aside`) has its place in the preview.
// Run: node ext/rules/project/desk-aside.mts
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import ts from "typescript"

const MODULES = path.resolve(import.meta.dirname, "../../../fe/apps/web/src/modules")

/** Every property a file writes, by its name. */
const namesOf = (file: string): ReadonlySet<string> => {
    const names = new Set<string>()
    const visit = (node: ts.Node): void => {
        if (ts.isPropertyAssignment(node) || ts.isShorthandPropertyAssignment(node)) names.add(node.name.getText())
        ts.forEachChild(node, visit)
    }
    visit(ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true))
    return names
}

/** What a preview writes itself, or in a file beside it that it imports. */
const placesOf = (name: string): ReadonlySet<string> => {
    const file = path.join(MODULES, "preview", name)
    const beside = [...readFileSync(file, "utf8").matchAll(/from "\.\/([\w-]+)"/g)].map(([, found]) => `${found}.ts`)
    return new Set([name, ...beside].flatMap((each) => [...namesOf(path.join(MODULES, "preview", each))]))
}

const previews = new Set(readdirSync(path.join(MODULES, "preview")))
const withAside = readdirSync(path.join(MODULES, "desk")).filter((name) =>
    namesOf(path.join(MODULES, "desk", name)).has("aside"),
)
const failures = withAside.flatMap((name) => {
    if (!previews.has(name)) return [`${name}: the desk has jobs with \`aside\` and no preview places them`]
    const names = placesOf(name)
    return names.has("usesPlayed") || names.has("asideJobs")
        ? []
        : [`${name}: the desk has jobs with \`aside\`, and its preview declares neither usesPlayed nor asideJobs`]
})
if (withAside.length === 0) failures.push("no desk with a job of `aside` was found")

for (const failure of failures) console.log(failure)
console.log(`desk-aside: ${failures.length === 0 ? `${withAside.length} passed` : `${failures.length} failed`}`)
process.exitCode = failures.length === 0 ? 0 : 1
