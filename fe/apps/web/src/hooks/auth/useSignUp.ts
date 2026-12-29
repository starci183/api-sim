"use client"

import { useRef, useState, useTransition } from "react"
import { authClient, sendEmailDoor, type AuthFailure } from "@/modules/auth"
import { isTooMany, openedAccount, TAKEN_CODE, type AccountDoors } from "./auth.shared"

/** Why no account was made: the address has one, a bad password, an address not let in, bad input, too many tries or no answer. */
export type SignUpFailure = "taken" | "password" | "notAllowed" | "invalid" | "tooMany" | "unavailable"

/** A refusal of one field, which stands until that field changes. */
export type SignUpFieldFailure = Extract<SignUpFailure, "taken" | "password">

/** What the sign-up form sends; without a name the account shows its address. */
export interface SignUpRequest {
    readonly email: string
    readonly password: string
    readonly name: string | undefined
}

/** The refusals the sign-up door names itself. */
const FAILURES: ReadonlyMap<string, SignUpFailure> = new Map([
    [TAKEN_CODE, "taken"],
    ["IDENTITY_PASSWORD_INVALID", "password"],
    ["SIGNUP_ACCESS_CLOSED", "notAllowed"],
])

const signUpFailureOf = (failed: AuthFailure): SignUpFailure => {
    if (isTooMany(failed)) return "tooMany"
    return FAILURES.get(failed.code) ?? (failed.kind === "invalid" ? "invalid" : "unavailable")
}

/**
 * The doors of one sign-up. The door that makes the account sets the session cookie itself, so the client only has to ask for the
 * session, as after a reload. When that answers nothing, the new account signs in with what was just typed.
 */
const doorsOf = ({ email, password, name }: SignUpRequest): AccountDoors => {
    const signIn = (): Promise<AuthFailure | undefined> => authClient.signInWithPassword(email, password)
    return {
        open: () => sendEmailDoor("signup", { email, password, ...(name === undefined ? {} : { name }) }),
        enter: async () => ((await authClient.refreshAccessToken()) === undefined ? signIn() : undefined),
        signIn,
    }
}

/** What the sign-up hook answers: whether a request runs, why the last one failed, the sign-up itself, `reject` and `amend`. */
export interface SignUp {
    readonly failure: SignUpFailure | undefined
    readonly pending: boolean
    readonly signUp: (request: SignUpRequest) => void
    readonly reject: () => void
    /** Drops the refusal of a field the reader is changing: the browser sends no form while one of its fields is refused. */
    readonly amend: (refused: SignUpFieldFailure) => void
}

/**
 * Makes an account and signs in at once; when the answer is lost, the sign-in door says whether the account is there. The
 * password lives only in that one press; what is kept is the address nobody could answer for. A success needs no state here: the
 * session effect moves the reader to signed in.
 */
export const useSignUp = (): SignUp => {
    const [failure, setFailure] = useState<SignUpFailure>()
    const [pending, startTransition] = useTransition()
    const unknownEmail = useRef<string | undefined>(undefined)
    const signUp = (request: SignUpRequest): void =>
        startTransition(async () => {
            const { failure: failed, isUnknown } = await openedAccount(
                doorsOf(request),
                unknownEmail.current === request.email,
            )
            unknownEmail.current = isUnknown ? request.email : undefined
            setFailure(failed === undefined ? undefined : signUpFailureOf(failed))
        })
    return {
        failure,
        pending,
        signUp,
        reject: () => setFailure("invalid"),
        amend: (refused) => setFailure((current) => (current === refused ? undefined : current)),
    }
}
