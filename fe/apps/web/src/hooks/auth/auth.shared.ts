import type { AuthFailure } from "@/modules/auth"

/** The codes of a door that was knocked on too often. */
const TOO_MANY_CODES: ReadonlySet<string> = new Set(["IDENTITY_TOO_MANY_ATTEMPTS", "HTTP_SECURITY_RATE_LIMITED", "429"])

/** True when the server asks the reader to wait before the next try. */
export const isTooMany = (failure: AuthFailure): boolean => TOO_MANY_CODES.has(failure.code)
