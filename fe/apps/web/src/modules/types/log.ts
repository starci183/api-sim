/** One piece of text a line of the log holds, such as the headers or a body. */
export interface LogBlock {
    readonly id: string
    readonly title: string
    readonly code: string
    readonly language: string
}

/** One fact about a line, as a term and its words. */
export interface LogFact {
    readonly id: string
    readonly term: string
    readonly description: string
}

/** One line of the log, already in the reader's words. */
export interface LogLineView {
    readonly id: string
    /** The time, the kind, the call, the status and how long it took. */
    readonly title: string
    /** Why the try failed, in plain words, or an empty string. */
    readonly reason: string
    readonly facts: ReadonlyArray<LogFact>
    readonly blocks: ReadonlyArray<LogBlock>
    /** The webhook behind the line, which can be sent again now, or an empty string. */
    readonly replayId: string
}
