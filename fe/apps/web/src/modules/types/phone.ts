/** A message of a chat, as far as grouping needs it: which side of the talk wrote it. */
export interface SidedMessage {
    readonly side: string
}

/** What a phone shows round the app on it. */
export interface PhoneScreen {
    /** The name of the screen for a screen reader. */
    readonly label: string
    /** The clock of the status bar, already written as the reader's language writes it. */
    readonly clock: string
    /** How full the battery is, in percent. */
    readonly battery: number
}
