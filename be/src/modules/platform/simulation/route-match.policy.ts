import type { SimulationRoute } from "@modules/platform/simulation-vendor"

const PARAM = /^:([A-Za-z_]\w*)(:.*)?$/

/** The route that answers a call, with its decoded `:name` parts. */
export interface RouteMatch<State> {
    /** The first route whose method and pattern fit the call. */
    readonly route: SimulationRoute<State>
    /** What the `:name` and `*name` parts of the pattern took from the path. */
    readonly params: Readonly<Record<string, string>>
}

const partsOf = (path: string): Array<string> => path.split("/").filter((part) => part !== "")

/** Percent-decodes one path part; a broken escape stays as it was written and never throws. */
const decoded = (part: string): string => {
    const escaped = part.replaceAll("+", "%2B").replaceAll("&", "%26")
    return new URLSearchParams(`v=${escaped}`).get("v") ?? part
}

/** The name and value one pattern part binds, an empty list for a literal that matches, or null for a miss. */
const bind = (expected: string, part: string): Array<[string, string]> | null => {
    const found = PARAM.exec(expected)
    if (!found?.[1]) return expected === part ? [] : null
    const suffix = found[2] ?? ""
    if (!part.endsWith(suffix) || part.length === suffix.length) return null
    return [[found[1], decoded(part.slice(0, part.length - suffix.length))]]
}

const paramsOf = (pattern: string, path: string): Record<string, string> | null => {
    const expected = partsOf(pattern)
    const parts = partsOf(path)
    const last = expected.at(-1)
    const rest = last?.startsWith("*") ? last.slice(1) : null
    const fixed = rest === null ? expected : expected.slice(0, -1)
    if (rest === null ? parts.length !== fixed.length : parts.length < fixed.length) return null
    const found: Array<[string, string]> = []
    for (const [index, piece] of fixed.entries()) {
        const bound = bind(piece, parts[index] ?? "")
        if (bound === null) return null
        found.push(...bound)
    }
    if (rest !== null)
        found.push([
            rest,
            parts
                .slice(fixed.length)
                .map((part) => decoded(part))
                .join("/"),
        ])
    return Object.fromEntries(found)
}

/** The first route whose method and pattern match. A trailing slash is ignored on both sides. */
export const matchRoute = <State>(
    routes: ReadonlyArray<SimulationRoute<State>>,
    method: string,
    path: string,
): RouteMatch<State> | null => {
    for (const route of routes) {
        const params = route.method === method ? paramsOf(route.pattern, path) : null
        if (params !== null) return { route, params }
    }
    return null
}
