import type { AuthFailure } from "@/modules/auth"

/** The codes of a door that was knocked on too often. */
const TOO_MANY_CODES: ReadonlySet<string> = new Set(["IDENTITY_TOO_MANY_ATTEMPTS", "HTTP_SECURITY_RATE_LIMITED", "429"])

/** True when the server asks the reader to wait before the next try. */
export const isTooMany = (failure: AuthFailure): boolean => TOO_MANY_CODES.has(failure.code)

/** The refusal of an address that has an account. */
export const TAKEN_CODE = "IDENTITY_EMAIL_TAKEN"

/** What a sign-up may ask, each with the details as typed; each answers its failure, or nothing. */
export interface AccountDoors {
    /** Makes the account. */
    readonly open: () => Promise<AuthFailure | undefined>
    /** Goes in with the session the new account came with. */
    readonly enter: () => Promise<AuthFailure | undefined>
    readonly signIn: () => Promise<AuthFailure | undefined>
}

/** How a sign-up ended. */
export interface AccountAnswer {
    readonly failure: AuthFailure | undefined
    /** True when the account may be there and the reader is not in: the last door gave no answer. */
    readonly isUnknown: boolean
}

/** True when the request went out and the answer was lost: the account may have been made. */
const isLost = (failure: AuthFailure): boolean => failure.kind === "unavailable" && !isTooMany(failure)

/**
 * Makes an account. When the answer is lost the account may be there, so the same details sign in once before anything
 * is said. `wasUnknown` is the end of the last try with this address: then "taken" may mean the account it made.
 */
export const openedAccount = async (doors: AccountDoors, wasUnknown: boolean): Promise<AccountAnswer> => {
    const refused = await doors.open()
    const isMaybeMade = refused === undefined || isLost(refused) || (wasUnknown && refused.code === TAKEN_CODE)
    if (!isMaybeMade) return { failure: refused, isUnknown: false }
    const failed = await (refused === undefined ? doors.enter() : doors.signIn())
    if (failed === undefined) return { failure: undefined, isUnknown: false }
    return { failure: refused ?? failed, isUnknown: isLost(failed) }
}
