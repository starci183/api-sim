import type { SimulationHeaders } from "@modules/platform/simulation-vendor"

/** The end of a name whose value is a secret wherever it stands: header, query, form, JSON or a string inside any of them. */
const SECRET_NAME = /secret_key|secret|token|code_verifier/gi
/** An opening quote as it stands in plain, JSON-escaped or URL-encoded text. */
const QUOTE = String.raw`(?:\\*"|'|%22)?`
/** The value after such a name in a query, form, header or JSON text. */
const PAIR_VALUE = new RegExp(
    QUOTE + String.raw`\s*(?:[=:]|%3[AD])\s*` + QUOTE + String.raw`([^"'&\\\s,{}[\]<>;%]+)`,
    "iy",
)
/** The value after such a name in a multipart part. */
const PART_VALUE = /"\r?\n\r?\n([^\r\n]+)/y
const CREDENTIAL_HEADERS = new Set(["authorization", "proxy-authorization", "cookie", "set-cookie"])
/** A value this short is already shorter than what a mask keeps, and replacing it everywhere would eat plain text. */
const MIN_REPLACED = 5
const KEPT = 4

/** A secret with its last four characters only. */
export const maskValue = (value: string): string => (value.length > KEPT ? `****${value.slice(-KEPT)}` : "****")

/** The credential a header carries, without its scheme word. */
const credentialsOf = (headers: SimulationHeaders): Array<string> =>
    Object.entries(headers)
        .filter(([name]) => CREDENTIAL_HEADERS.has(name.toLowerCase()))
        .map(([, value]) => value.slice(value.indexOf(" ") + 1))

/** The value `pattern` finds right at `from`, or an empty text. */
const valueAt = (pattern: RegExp, text: string, from: number): string => {
    pattern.lastIndex = from
    return pattern.exec(text)?.[1] ?? ""
}

/** The values that follow a secret name in one text. */
const pairsIn = (text: string): Array<string> =>
    [...text.matchAll(SECRET_NAME)].flatMap((name) => {
        const end = name.index + name[0].length
        return [valueAt(PAIR_VALUE, text, end), valueAt(PART_VALUE, text, end)]
    })

/** Every secret value found in the headers and texts of one exchange. */
export const findSecrets = (headers: ReadonlyArray<SimulationHeaders>, texts: ReadonlyArray<string>): Array<string> => {
    const everything = [
        ...texts,
        ...headers.flatMap((list) => Object.entries(list).map(([name, value]) => `${name}=${value}`)),
    ]
    return [...headers.flatMap((list) => credentialsOf(list)), ...everything.flatMap((text) => pairsIn(text))].filter(
        (value) => value !== "" && !value.startsWith("****"),
    )
}

/** The text with every known secret, plain, URL-encoded or JSON-escaped, masked. */
export const maskText = (text: string, secrets: ReadonlyArray<string>): string =>
    [...new Set(secrets)]
        .filter((secret) => secret.length >= MIN_REPLACED)
        .sort((left, right) => right.length - left.length)
        .reduce(
            (masked, secret) =>
                [secret, encodeURIComponent(secret), JSON.stringify(secret).slice(1, -1)].reduce(
                    (current, form) => current.replaceAll(form, maskValue(secret)),
                    masked,
                ),
            text,
        )

/** The forms a secret has in a text: plain, in an address, in a form, in JSON. */
const formsOf = (secret: string): Array<string> => [
    secret,
    encodeURIComponent(secret),
    new URLSearchParams([["", secret]]).toString().slice(1),
    JSON.stringify(secret).slice(1, -1),
]

/** The text without anything of these secrets, not even their last characters: they may be real. */
export const hideText = (text: string, hidden: ReadonlyArray<string>): string =>
    hidden
        .toSorted((left, right) => right.length - left.length)
        .flatMap((secret) => formsOf(secret))
        .reduce((current, form) => current.replaceAll(form, "****"), text)

/** The headers without these secrets, also where a Basic credential wraps one. */
export const hideHeaders = (headers: SimulationHeaders, hidden: ReadonlyArray<string>): SimulationHeaders =>
    Object.fromEntries(
        Object.entries(headers).map(([name, value]) => {
            const [scheme = "", credential = ""] = value.split(" ", 2)
            const inside = scheme.toLowerCase() === "basic" ? Buffer.from(credential, "base64").toString("utf8") : ""
            const isWrapped = hidden.some((secret) => inside.includes(secret))
            return [name, isWrapped ? `${scheme} ****` : hideText(value, hidden)]
        }),
    )

/** The headers with secrets masked; a credential header keeps its scheme word. */
export const maskHeaders = (headers: SimulationHeaders, secrets: ReadonlyArray<string>): SimulationHeaders =>
    Object.fromEntries(
        Object.entries(headers).map(([name, value]) => {
            if (!CREDENTIAL_HEADERS.has(name.toLowerCase())) return [name, maskText(value, secrets)]
            const space = value.indexOf(" ")
            return [name, `${value.slice(0, space + 1)}${maskValue(value.slice(space + 1))}`]
        }),
    )
