/** Who may make an account: everyone, the addresses on a list, or nobody. */
export type SignupMode = "open" | "allowlist" | "closed"

/** The ways into the tool the server offers now. */
export interface SignInOptions {
    readonly google: boolean
    readonly signup: SignupMode
}

/** The button that signs in with Google, and the word between it and the form. */
export interface EntryGoogleView {
    readonly label: string
    readonly pendingLabel: string
    readonly divider: string
    /** The server has not said yet whether Google is on: its place is held. */
    readonly isWaiting: boolean
    /** The browser is leaving for Google. */
    readonly isPending: boolean
}

/** Why the reader is not in yet; with a label for trying again when trying again may help. */
export interface EntryProblemView {
    readonly message: string
    readonly retryLabel?: string
}

/** The way to the other entry page. */
export interface EntryDoorView {
    readonly question: string
    readonly label: string
    readonly href: string
}

/** What the card of an entry page says around its form. */
export interface EntryCardView {
    readonly title: string
    /** One sentence under the title: what the reader is getting into. */
    readonly lead: string
    readonly google: EntryGoogleView | undefined
    /** Signing in with Google failed: said above its button. */
    readonly googleProblem: string | undefined
    readonly problem: EntryProblemView | undefined
    readonly door: EntryDoorView | undefined
}
