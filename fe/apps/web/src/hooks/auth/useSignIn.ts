"use client"

import { useState, useTransition } from "react"
import { authClient, type AuthFailure } from "@/modules/auth"
import { isTooMany } from "./auth.shared"

/** Why a sign-in failed: refused credentials, rejected input, too many tries or no answer from the server. */
export type SignInFailure = "refused" | "invalid" | "tooMany" | "unavailable"

/** The failure a refusal of the sign-in door stands for; an unknown one reads as no answer. */
const signInFailureOf = (failed: AuthFailure): SignInFailure => {
    if (isTooMany(failed)) return "tooMany"
    return failed.kind === "refused" || failed.kind === "invalid" ? failed.kind : "unavailable"
}

/** What the sign-in hook answers: whether a request runs, why the last one failed, the sign-in itself and `reject`. */
export interface SignIn {
    readonly failure: SignInFailure | undefined
    readonly pending: boolean
    readonly signIn: (email: string, password: string) => void
    readonly reject: () => void
}

/**
 * Signs the reader in with an email and a password through modules/auth: whether a request runs, why the last one failed,
 * the sign-in itself and `reject` for input the form could not read. A success needs no state here: the session effect
 * moves the reader to signed in.
 */
export const useSignIn = (): SignIn => {
    const [failure, setFailure] = useState<SignInFailure>()
    const [pending, startTransition] = useTransition()
    const signIn = (email: string, password: string): void =>
        startTransition(async () => {
            const failed = await authClient.signInWithPassword(email, password)
            setFailure(failed === undefined ? undefined : signInFailureOf(failed))
        })
    return { failure, pending, signIn, reject: (): void => setFailure("invalid") }
}
