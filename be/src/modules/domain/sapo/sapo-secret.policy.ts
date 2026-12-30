import type { SimulationRequest } from "@modules/platform/simulation-vendor"

/** The key and secret of an `Authorization: Basic` header, or two empty texts. */
export const basicOf = (header: string | undefined): readonly [string, string] => {
    const encoded = /^Basic +(\S+)$/i.exec(header ?? "")?.[1]
    if (encoded === undefined) return ["", ""]
    const text = Buffer.from(encoded, "base64").toString("utf8")
    const at = text.indexOf(":")
    return at < 0 ? ["", ""] : [text.slice(0, at), text.slice(at + 1)]
}

/** The token of the `X-Sapo-Access-Token` header, or an empty text. */
export const accessTokenOf = (headers: SimulationRequest["headers"]): string => headers["x-sapo-access-token"] ?? ""
