import { createHash, timingSafeEqual } from "node:crypto"

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000
const DATE_TIME_LENGTH = 19

const digest = (text: string): Buffer => createHash("sha256").update(text).digest()

/** Equality of a given secret and the real one, in a time that does not depend on where they differ; empty never matches. */
export const matchesSecret = (given: string, expected: string): boolean =>
    expected !== "" && timingSafeEqual(digest(given), digest(expected))

/** A moment as the answers write it, `2026-12-30T10:02:00` in Vietnam time. Guess: MISA names no time zone. */
export const misaTime = (iso: string): string =>
    new Date(Date.parse(iso) + VIETNAM_OFFSET_MS).toISOString().slice(0, DATE_TIME_LENGTH)

/** A stable GUID made from these words, so a reset gives the same ids back. */
export const misaGuid = (...words: ReadonlyArray<string>): string => {
    const hex = digest(words.join(":")).toString("hex")
    const part = (from: number, to: number): string => hex.slice(from, to)
    return `${part(0, 8)}-${part(8, 12)}-4${part(13, 16)}-8${part(17, 20)}-${part(20, 32)}`
}
