// A vendor's refusal of an act on the page is said in the reader's language: each of its codes has words in vi and en.
// Run: node ext/rules/project/refusal-words.mts
import { readdirSync, readFileSync, existsSync } from "node:fs"
import path from "node:path"

const ROOT = path.resolve(import.meta.dirname, "../../..")
const DOMAIN = path.join(ROOT, "be/src/modules/domain")
const MESSAGES = path.join(ROOT, "fe/apps/web/src/modules/i18n/messages")

/** The codes no act on the page is refused with by name, and why. */
const NOT_SAID = new Set([
    // a body of the wrong shape; the forms of the page do not send one
    "InputInvalid",
    "ActionInput",
    // what a vendor's API answers an app, in the vendor's own words
    "CallRefused",
    "Refused",
    "TokenExpired",
    "TokenInvalid",
    "MissingObject",
    "Parameter",
    "OutsideWindow",
    "Blocked",
    "Permission",
    "AppRate",
    "PageRate",
    "CallRate",
    "AlreadyReplied",
    "MediaNotReady",
])

/** The vendors that have refusals of their own. */
const vendors = readdirSync(DOMAIN).filter((name) => existsSync(path.join(DOMAIN, name, "errors", `${name}.error.ts`)))

/** The codes of a vendor's enum, as member name and wire value. */
const codesOf = (vendor: string): ReadonlyArray<readonly [string, string]> => {
    const source = readFileSync(path.join(DOMAIN, vendor, "errors", `${vendor}.error.ts`), "utf8")
    const body = /export enum \w+ErrorCode \{([\s\S]*?)\n\}/.exec(source)?.[1] ?? ""
    return [...body.matchAll(/^\s*(\w+) = "([A-Z0-9_]+)"/gm)].map((found) => [found[1] ?? "", found[2] ?? ""])
}

interface Words {
    readonly workbench: { readonly desk: Record<string, { readonly refusals?: Record<string, string> } | undefined> }
}

const words = ["vi", "en"].map(
    (language) =>
        [language, JSON.parse(readFileSync(path.join(MESSAGES, `${language}.json`), "utf8")) as Words] as const,
)

// the platform's own modules keep refusals that are not a vendor's
const NOT_VENDORS = new Set(["access-keys", "mcp", "identity", "signup-access", "scenarios", "cross-vendor-scenarios"])

let said = 0
const failures: Array<string> = []
for (const vendor of vendors) {
    if (NOT_VENDORS.has(vendor)) continue
    for (const [member, code] of codesOf(vendor)) {
        if (NOT_SAID.has(member)) continue
        said += 1
        for (const [language, file] of words) {
            if (!file.workbench.desk[vendor]?.refusals?.[code])
                failures.push(`${vendor}: ${code} has no words at workbench.desk.${vendor}.refusals in ${language}`)
        }
    }
}
if (said === 0) failures.push("no code of a refusal was found")

for (const failure of failures) console.log(failure)
console.log(`refusal-words: ${failures.length === 0 ? `${said} passed` : `${failures.length} failed`}`)
process.exitCode = failures.length === 0 ? 0 : 1
