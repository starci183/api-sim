import { createHash, timingSafeEqual } from "node:crypto"

/** The SHA-256 of `name:password` in lower-case hex, as Trip.com's `Authorization` header holds it. */
export const tripAuthorization = (accountName: string, password: string): string =>
    createHash("sha256").update(`${accountName}:${password}`).digest("hex")

/** Whether two secrets are equal, without telling where they differ; an empty one equals nothing. */
export const tripSame = (given: string, kept: string): boolean => {
    const left = Buffer.from(given)
    const right = Buffer.from(kept)
    return left.length > 0 && left.length === right.length && timingSafeEqual(left, right)
}
