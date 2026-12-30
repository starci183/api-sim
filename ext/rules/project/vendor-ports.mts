// Every vendor that listens does so on the port README's table writes for it.
// Run: node ext/rules/project/vendor-ports.mts
import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"

const ROOT = path.resolve(import.meta.dirname, "../../..")
const DOMAIN = path.join(ROOT, "be/src/modules/domain")

const textOf = (file: string): string => readFileSync(file, "utf8").replaceAll("\r\n", "\n")

/** The port of a vendor with offset 0, from the simulation's own default. */
const base = Number(
    /DEFAULT_VENDOR_BASE_PORT = (\d+)/.exec(
        textOf(path.join(ROOT, "be/src/modules/platform/simulation/simulation.config.ts")),
    )?.[1],
)

/** README's rows: "4911 to 4916" names its vendors in the order of their ports. */
const written = textOf(path.join(ROOT, "README.md"))
    .split("\n")
    .flatMap((line) => {
        const row = /^\| (49\d\d)(?: to 49\d\d)? +\| (?:the vendors: )?(.+?) *\|/.exec(line)
        if (row === null) return []
        return row[2]
            .split(", ")
            .map((name, at) => ({ name: name.toLowerCase().replaceAll(/[^a-z0-9]/g, ""), port: Number(row[1]) + at }))
    })

/** Each domain module's own vendor file; a vendor without a port declares `portOffset: null` and is left out. */
const declared = readdirSync(DOMAIN).flatMap((folder) => {
    const file = path.join(DOMAIN, folder, `${folder}-vendor.policy.ts`)
    if (!existsSync(file)) return []
    const source = textOf(file)
    const id = /^ {4}id: "([a-z0-9-]+)"/m.exec(source)?.[1]
    const offset = /^ {4}portOffset: (\d+),/m.exec(source)?.[1]
    return id === undefined || offset === undefined ? [] : [{ id, port: base + Number(offset) }]
})

const failures = declared.flatMap(({ id, port }) => {
    const row = written.find(({ name }) => name.startsWith(id.replaceAll("-", "")))
    return row?.port === port ? [] : [`${id} listens on ${port}, README's table writes ${row?.port ?? "no port"}`]
})
if (declared.length === 0) failures.push("no vendor with a port was found")

for (const failure of failures) console.log(failure)
console.log(`vendor-ports: ${failures.length === 0 ? `${declared.length} passed` : `${failures.length} failed`}`)
process.exitCode = failures.length === 0 ? 0 : 1
