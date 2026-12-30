/** Who may create an account. */
export interface SignupAccessOptions {
    /** The normalized addresses that may sign up; an empty list closes sign-up, absent leaves it open. */
    readonly allowlist?: ReadonlyArray<string>
    /** Whether the deployment holds a Google client; absent means it does not. */
    readonly google?: boolean
}
