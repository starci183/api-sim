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

/** What a line ended with: a plain answer, or a failure in words with what happens next. */
export interface LogResult {
    readonly isFailure: boolean
    readonly label: string
    /** What happens next to a webhook that failed, or an empty string. */
    readonly note: string
}

/** One line of the log as a row of the table, already in the reader's words. */
export interface LogRowView {
    readonly id: string
    readonly time: string
    /** The vendor's id, or nothing for a change that concerns all. */
    readonly vendor:
        | "sepay"
        | "meta"
        | "google"
        | "tiktok"
        | "zalo"
        | "telegram"
        | "misa"
        | "ezcloud"
        | "ipos"
        | "agoda"
        | "expedia"
        | "haravan"
        | "sapo"
        | "kiotviet"
        | "booking"
        | "traveloka"
        | "trip"
        | "dynamics365"
        | undefined
    readonly vendorName: string
    readonly kind: string
    readonly method: string
    readonly target: string
    readonly result: LogResult
    readonly duration: string
}

/** One closed part of an open line: what it says while closed, and what it opens to. */
export interface LogFold {
    readonly id: string
    readonly title: string
    readonly summary: string
    readonly blocks: ReadonlyArray<LogBlock>
}

/** One line opened: the verdict first, then the figures and the raw text. */
export interface LogDetailView {
    readonly title: string
    readonly when: string
    readonly verdict: string
    /** How many times the webhook went and how many tries are left, or an empty string. */
    readonly tries: string
    /** The webhook behind the line, which can be sent again now, or an empty string. */
    readonly replayId: string
    /** True while the app has not accepted the webhook: sending it again is then the main thing to do. */
    readonly isReplayMain: boolean
    readonly facts: ReadonlyArray<LogFact>
    readonly folds: ReadonlyArray<LogFold>
    /** The ids of the folds that stand open. */
    readonly openFolds: ReadonlyArray<string>
}
