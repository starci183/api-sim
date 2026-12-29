import { isRecord } from "@modules/platform/primitives"
import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import { badRequest } from "./telegram-answer.policy"
import { multipartParts, type TelegramUpload } from "./telegram-multipart.policy"
import type { TelegramReader } from "./telegram.schema"

/** The parameters of one call, whichever way they came. A JSON value is kept as its text, as it would be in a form. */
export interface TelegramParams {
    /** Name to text. */
    readonly values: ReadonlyMap<string, string>
    /** The files of a multipart form by field name. */
    readonly files: ReadonlyMap<string, TelegramUpload>
}

/** What came of reading a text as JSON. */
interface JsonRead {
    readonly value: unknown
    readonly error: unknown
}

const attempt = (text: string): JsonRead => {
    try {
        const value: unknown = JSON.parse(text)
        return { value, error: null }
    } catch (error) {
        return { value: undefined, error }
    }
}

/** A JSON text as it reads, or undefined when it is none. */
export const parsedJson = (text: string): unknown => attempt(text).value

/** The members of a JSON object as parameters; null counts as left out. */
const membersOf = (value: unknown): Array<[string, string]> =>
    isRecord(value)
        ? Object.entries(value)
              .filter(([, member]) => member !== null && member !== undefined)
              .map(([name, member]) => [name, typeof member === "string" ? member : JSON.stringify(member)])
        : []

const multipartParams = (type: string, rawBody: Buffer): TelegramParams => {
    const parts = multipartParts(type, rawBody)
    const files = parts.filter((part) => part.isFile)
    const fields = parts.filter((part) => !part.isFile)
    return {
        values: new Map(fields.map((part): [string, string] => [part.field, part.upload.bytes.toString("utf8")])),
        files: new Map(files.map((part): [string, TelegramUpload] => [part.field, part.upload])),
    }
}

/** The parameters of a body by itself, as the answer to a webhook carries them: a JSON object, a form or a multipart form. */
export const paramsOfText = (body: string): TelegramParams => {
    const boundary = /^--([^\r\n]+)\r\n/.exec(body)?.[1]
    if (boundary !== undefined) return multipartParams(`boundary="${boundary}"`, Buffer.from(body))
    const read = parsedJson(body)
    return {
        values: new Map(isRecord(read) ? membersOf(read) : new URLSearchParams(body)),
        files: new Map<string, TelegramUpload>(),
    }
}

/** The parameters of a call: the query, then the body, which wins. */
export const paramsOfRequest = ({ query, headers, rawBody }: SimulationRequest): TelegramParams => {
    const type = headers["content-type"] ?? ""
    if (/^multipart\/form-data/i.test(type)) {
        const { values, files } = multipartParams(type, rawBody)
        return { values: new Map([...query, ...values]), files }
    }
    const body = rawBody.toString("utf8")
    if (/^application\/json/i.test(type) && body !== "" && !isRecord(parsedJson(body)))
        throw badRequest("can't parse request JSON object")
    return { values: new Map([...query, ...paramsOfText(body).values]), files: new Map<string, TelegramUpload>() }
}

/** A text parameter, empty when it was left out. */
export const textParam = ({ values }: TelegramParams, name: string): string => values.get(name) ?? ""

/** A whole number inside its bounds: what lies outside is brought to the nearest, what is no number is the fallback. */
export const numberParam = (
    params: TelegramParams,
    name: string,
    { least, most, fallback }: Readonly<Record<"least" | "most" | "fallback", number>>,
): number => {
    const text = textParam(params, name).trim()
    return /^-?\d{1,15}$/.test(text) ? Math.min(most, Math.max(least, Number(text))) : fallback
}

/** A yes or no; false when it was left out. */
export const flagParam = (params: TelegramParams, name: string): boolean =>
    /^(?:true|1|yes)$/i.test(textParam(params, name).trim())

/** A parameter that is JSON, read by its schema; null when it was left out. A wrong one is refused by name. */
export const jsonParam = <T>(params: TelegramParams, name: string, schema: TelegramReader<T>): T | null => {
    const text = textParam(params, name)
    if (text === "") return null
    const read = schema.safeParse(parsedJson(text))
    if (read.success) return read.data
    throw badRequest(`can't parse ${name.replaceAll("_", " ")} JSON object`)
}
