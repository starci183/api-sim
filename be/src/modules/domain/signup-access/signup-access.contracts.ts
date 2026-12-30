/** Who may create an account. */
export interface SignupAccessRules {
    /** The normalized addresses that may sign up (none closes sign-up); null leaves it open. */
    readonly allowlist: ReadonlyArray<string> | null
    /** Whether a Google client is configured. */
    readonly google: boolean
}

/** Who may create an account here: anyone, listed addresses only, or nobody. */
export type SignupMode = "open" | "allowlist" | "closed"

/** Which ways of signing in work on this installation. */
export interface SignInOptions {
    /** Whether Google sign-in works: a Google client is configured and sign-up is not closed. */
    readonly google: boolean
    /** Who may create an account. */
    readonly signup: SignupMode
}
