import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import { isRecord } from "@modules/platform/primitives"
import { badParameter } from "./errors.policy"
import type { GraphParams } from "./graph.contracts"

const VERSION = /^v\d+(?:\.\d+)?$/

/** The path without its version, if it has one, split at `/`. */
export const segmentsOf = (path: string): Array<string> => {
    const parts = path.split("/").filter((part) => part !== "")
    return VERSION.test(parts[0] ?? "") ? parts.slice(1) : parts
}

/** Reads a JSON text; a broken one is the caller's mistake. */
export const jsonOf = (text: string, name: string): unknown => {
    try {
        const value: unknown = JSON.parse(text)
        return value
    } catch (error) {
        throw badParameter(`${name} must be valid JSON. ${String(error)}`)
    }
}

/** The parameter as a text; a number or a flag of a JSON body reads as its text. */
export const textOf = (params: GraphParams, name: string): string | null => {
    const value = params[name]
    if (typeof value === "string") return value
    return typeof value === "number" || typeof value === "boolean" ? String(value) : null
}

/** A text the call cannot do without. */
export const requiredText = (params: GraphParams, name: string): string => {
    const value = textOf(params, name)
    if (value === null || value === "") throw badParameter(`The parameter ${name} is required.`)
    return value
}

/** A structured parameter: itself in a JSON body, JSON text in a form; null when absent. */
export const structured = (params: GraphParams, name: string): unknown => {
    const value = params[name]
    if (value === undefined || value === null || value === "") return null
    return typeof value === "string" ? jsonOf(value, name) : value
}

/** A structured parameter that must be an object. */
export const objectOf = (params: GraphParams, name: string): GraphParams | null => {
    const value = structured(params, name)
    if (value === null) return null
    if (!isRecord(value) || Array.isArray(value)) throw badParameter(`${name} must be an object.`)
    return value
}

const PART_NAME = /[ ;]name="([^"]*)"/
const FILE_NAME = /[ ;]filename="([^"]*)"/
const BOUNDARY = /boundary="?([^";]+)"?/

/** The name and text of one part; a file reads as its file name. */
const partOf = (part: string): Array<[string, string]> => {
    const split = part.indexOf("\r\n\r\n")
    if (split < 0) return []
    const head = part.slice(0, split)
    const name = PART_NAME.exec(head)?.[1]
    if (name === undefined) return []
    const value =
        FILE_NAME.exec(head)?.[1] ?? part.slice(split + 4, part.endsWith("\r\n") ? part.length - 2 : part.length)
    return [[name, value]]
}

/** The fields of a `multipart/form-data` body; file bytes are not kept. */
const formEntries = (contentType: string, body: Buffer): Array<[string, string]> => {
    const boundary = BOUNDARY.exec(contentType)?.[1]
    if (!boundary) throw badParameter("The multipart body has no boundary.")
    return body
        .toString("utf8")
        .split(`--${boundary}`)
        .flatMap((part) => partOf(part))
}

const bodyParams = (request: SimulationRequest): GraphParams => {
    if (request.rawBody.length === 0) return {}
    const type = request.headers["content-type"] ?? ""
    if (type.startsWith("multipart/")) return Object.fromEntries(formEntries(type, request.rawBody))
    const text = request.rawBody.toString("utf8")
    if (type.includes("json") || text.startsWith("{")) {
        const value = jsonOf(text, "The body")
        if (!isRecord(value) || Array.isArray(value)) throw badParameter("The body must be an object.")
        return value
    }
    return Object.fromEntries(new URLSearchParams(text))
}

/** Query and body together; the body wins. */
export const paramsOf = (request: SimulationRequest): GraphParams => ({
    ...Object.fromEntries(request.query),
    ...bodyParams(request),
})

/** The token of the `Authorization` header, else of `access_token`. */
export const presentedToken = (request: SimulationRequest, params: GraphParams): string | null => {
    const [scheme = "", value = ""] = (request.headers.authorization ?? "").split(" ")
    if (["bearer", "oauth"].includes(scheme.toLowerCase()) && value !== "") return value
    return textOf(params, "access_token")
}
