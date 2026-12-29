/** Who may create an account. */
export interface SignupAccessRules {
    /** The normalized addresses that may sign up (none closes sign-up); null leaves it open. */
    readonly allowlist: ReadonlyArray<string> | null
}
