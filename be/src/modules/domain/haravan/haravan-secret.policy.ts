import { createHash, timingSafeEqual } from "node:crypto"

const digest = (text: string): Buffer => createHash("sha256").update(text).digest()

/** Equality of a given secret and the real one, in a time that does not depend on where they differ; empty never matches. */
export const matchesSecret = (given: string, expected: string): boolean =>
    expected !== "" && timingSafeEqual(digest(given), digest(expected))

/** The token of an `Authorization: Bearer` header, or an empty text. */
export const bearerOf = (header: string | undefined): string => /^Bearer +(\S+)$/i.exec(header ?? "")?.[1] ?? ""
