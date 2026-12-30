// The web reads its public addresses while it is built. A build argument the Dockerfile does not name is dropped without a
// word, and the page then keeps the address for development: a release would show its pictures from 127.0.0.1.
import assert from "node:assert/strict"
import { globSync, readFileSync } from "node:fs"
import path from "node:path"

const ROOT = path.resolve(import.meta.dirname, "../../..")
const WEB = path.join(ROOT, "fe/apps/web")

/** The public addresses that are read in a source and that the image does not hand to the build. */
const droppedIn = (sources: ReadonlyArray<string>, dockerfile: string): ReadonlyArray<string> => {
    const lines = dockerfile.split(/\r?\n/)
    const isHanded = (name: string): boolean =>
        lines.some((line) => line === `ARG ${name}` || line.startsWith(`ARG ${name}=`)) &&
        lines.includes(`ENV ${name}=$${name}`)
    const read = new Set(sources.flatMap((text) => text.match(/\bNEXT_PUBLIC_[A-Z0-9_]+/g) ?? []))
    return [...read].filter((name) => !isHanded(name)).toSorted()
}

const SAMPLE = "ARG NEXT_PUBLIC_A=x\nENV NEXT_PUBLIC_A=$NEXT_PUBLIC_A\nARG NEXT_PUBLIC_B=x\n"
assert.deepEqual(droppedIn(["NEXT_PUBLIC_A NEXT_PUBLIC_B", "NEXT_PUBLIC_C"], SAMPLE), [
    "NEXT_PUBLIC_B",
    "NEXT_PUBLIC_C",
])

const files = [
    path.join(WEB, "next.config.ts"),
    ...globSync("src/**/*.{ts,tsx}", { cwd: WEB }).map((file) => path.join(WEB, file)),
]
const sources = files.map((file) => readFileSync(file, "utf8"))
assert.ok(
    sources.some((text) => text.includes("process.env.NEXT_PUBLIC_")),
    "no public address is read: the folder this check looks in is gone",
)
const dropped = droppedIn(sources, readFileSync(path.join(WEB, "Dockerfile"), "utf8"))
assert.deepEqual(dropped, [], `fe/apps/web/Dockerfile names no ARG and ENV for ${dropped.join(", ")}`)
process.stdout.write(`web-image: ${files.length} files passed\n`)
