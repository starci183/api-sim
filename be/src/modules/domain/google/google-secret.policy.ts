import { createHash, timingSafeEqual } from "node:crypto"

/** Equality of a given secret and the real one, in a time that does not depend on where they differ; empty never matches. */
export const sameSecret = (given: string, expected: string): boolean => {
    const one = Buffer.from(given)
    const two = Buffer.from(expected)
    return two.length > 0 && one.length === two.length && timingSafeEqual(one, two)
}

/** The unpadded base64url SHA-256 of a text, as PKCE `S256` asks for. */
export const sha256Url = (text: string): string => createHash("sha256").update(text).digest("base64url")

/** The stable numeric account id (`sub`) of a profile: twenty-one digits. */
export const googleSubject = (profileId: string): string => {
    const hex = createHash("sha256").update(profileId).digest("hex")
    const digits = BigInt(`0x${hex.slice(0, 16)}`).toString()
    return `1${digits.padStart(20, "0").slice(0, 20)}`
}
