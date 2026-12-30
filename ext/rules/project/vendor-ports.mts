// Every vendor that listens does so on the port README's table writes for it, and the local stack hands that port out.
// Run: node ext/rules/project/vendor-ports.mts
import { readdirSync, readFileSync } from "node:fs"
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
const declared = readdirSync(DOMAIN).flatMap((folder) =>
    readdirSync(path.join(DOMAIN, folder))
        .filter((name) => /(?:^|-)vendor\.policy\.ts$/.test(name))
        .flatMap((name) => {
            const source = textOf(path.join(DOMAIN, folder, name))
            return [...source.matchAll(/^ {4}id: "([a-z0-9-]+)"[\s\S]*?^ {4}portOffset: (\d+|null),/gm)].flatMap(
                ([, id = "", offset = ""]) => (offset === "null" ? [] : [{ id, port: base + Number(offset) }]),
            )
        }),
)

/** The ports the api of the local stack hands out, each range opened: "127.0.0.1:4911-4916:4911-4916". */
const local = textOf(path.join(ROOT, ".starcistacks/dev/app/infra/compose/local.yaml"))
const handedOut = new Set(
    [...local.matchAll(/^ +- "127\.0\.0\.1:(\d+)(?:-(\d+))?:\d+(?:-\d+)?"$/gm)].flatMap(([, from, to]) =>
        Array.from({ length: Number(to ?? from) - Number(from) + 1 }, (_, at) => Number(from) + at),
    ),
)

const failures = declared.flatMap(({ id, port }) => {
    const row = written.find(({ name }) => name.startsWith(id.replaceAll("-", "")))
    return [
        ...(row?.port === port ? [] : [`${id} listens on ${port}, README's table writes ${row?.port ?? "no port"}`]),
        ...(handedOut.has(port) ? [] : [`${id} listens on ${port}, and the local stack does not hand that port out`]),
    ]
})
for (const { name, port } of written)
    if (port >= base && !declared.some((vendor) => vendor.port === port))
        failures.push(`README's table writes ${name} on ${port}, and no vendor listens there`)
if (declared.length === 0) failures.push("no vendor with a port was found")

for (const failure of failures) console.log(failure)
console.log(`vendor-ports: ${failures.length === 0 ? `${declared.length} passed` : `${failures.length} failed`}`)
process.exitCode = failures.length === 0 ? 0 : 1
