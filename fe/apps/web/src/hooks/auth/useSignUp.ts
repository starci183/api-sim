"use client"

import { useState, useTransition } from "react"
import { authClient, sendEmailDoor, type AuthFailure } from "@/modules/auth"
import { isTooMany } from "./auth.shared"

/** Why no account was made: the address has one, a bad password, an address not let in, bad input, too many tries or no answer. */
export type SignUpFailure = "taken" | "password" | "notAllowed" | "invalid" | "tooMany" | "unavailable"

/** What the sign-up form sends; without a name the account shows its address. */
export interface SignUpRequest {
    readonly email: string
    readonly password: string
    readonly name: string | undefined
}

/** The refusals the sign-up door names itself. */
const FAILURES: ReadonlyMap<string, SignUpFailure> = new Map([
    ["IDENTITY_EMAIL_TAKEN", "taken"],
    ["IDENTITY_PASSWORD_INVALID", "password"],
    ["SIGNUP_ACCESS_CLOSED", "notAllowed"],
])

const signUpFailureOf = (failed: AuthFailure): SignUpFailure => {
    if (isTooMany(failed)) return "tooMany"
    return FAILURES.get(failed.code) ?? (failed.kind === "invalid" ? "invalid" : "unavailable")
}

/**
 * Makes the account and leaves the reader signed in: the door sets the session cookie itself, so the client only has to ask for the
 * session, as after a reload. When that answers nothing, the new account signs in with what was just typed.
 */
const openAccount = async (request: SignUpRequest): Promise<AuthFailure | undefined> => {
    const refused = await sendEmailDoor("signup", {
        email: request.email,
        password: request.password,
        ...(request.name === undefined ? {} : { name: request.name }),
    })
    if (refused !== undefined) return refused
    const token = await authClient.refreshAccessToken()
    return token === undefined ? authClient.signInWithPassword(request.email, request.password) : undefined
}

/** What the sign-up hook answers: whether a request runs, why the last one failed, the sign-up itself and `reject`. */
export interface SignUp {
    readonly failure: SignUpFailure | undefined
    readonly pending: boolean
    readonly signUp: (request: SignUpRequest) => void
    readonly reject: () => void
}

/** Makes an account and signs in at once. A success needs no state here: the session effect moves the reader to signed in. */
export const useSignUp = (): SignUp => {
    const [failure, setFailure] = useState<SignUpFailure>()
    const [pending, startTransition] = useTransition()
    const signUp = (request: SignUpRequest): void =>
        startTransition(async () => {
            const failed = await openAccount(request)
            setFailure(failed === undefined ? undefined : signUpFailureOf(failed))
        })
    return { failure, pending, signUp, reject: (): void => setFailure("invalid") }
}
