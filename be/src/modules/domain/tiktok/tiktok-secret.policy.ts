import { timingSafeEqual } from "node:crypto"

/** Equality of a given secret and the real one, in a time that does not depend on where they differ; empty never matches. */
export const sameSecret = (given: string, expected: string): boolean => {
    const one = Buffer.from(given)
    const two = Buffer.from(expected)
    return two.length > 0 && one.length === two.length && timingSafeEqual(one, two)
}
