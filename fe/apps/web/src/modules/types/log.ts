import type { VendorId } from "@/modules/config"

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

/** One job of the log as a row of the list: a call, an act, or a webhook with all its tries. */
export interface LogJobView {
    /** Names the job whatever line of it is the newest. */
    readonly key: string
    /** The newest line of the job, which the row opens. */
    readonly id: string
    readonly time: string
    /** Whose logo stands at the row, or nothing for a change that concerns all. */
    readonly vendor: VendorId | undefined
    /** What happened, in the reader's words. */
    readonly title: string
    /** Whose job it is and how it ended. */
    readonly about: string
}

/** The jobs of the log: the failed ones that still need the reader apart from the rest. */
export interface LogJobs {
    readonly problems: ReadonlyArray<LogJobView>
    readonly rest: ReadonlyArray<LogJobView>
}

/** One try of a webhook, or the one still to come. */
export interface LogTryView {
    readonly id: string
    readonly title: string
    readonly time: string
    readonly about: string
    readonly status: "done" | "error" | "waiting"
}

/** One side of an open line, such as what was sent. */
export interface LogPart {
    readonly id: string
    readonly title: string
    readonly blocks: ReadonlyArray<LogBlock>
}

/** What the reader does about a failure, in one sentence and its reason. */
export interface LogAdvice {
    readonly title: string
    readonly text: string
}

/** One line opened: why it ended as it did, then the tries, the figures and the raw text. */
export interface LogDetailView {
    /** Whose line it is and when it came. */
    readonly when: string
    readonly isFailure: boolean
    /** How it ended. */
    readonly cause: string
    /** What happens next and how often the webhook went, or an empty string. */
    readonly followUp: string
    /** What to do about a webhook that did not arrive, or `null` where nothing is asked of the reader. */
    readonly advice: LogAdvice | null
    /** What the tries do not show: that no try is left, that a later one arrived, or whose schedule it was; else an empty string. */
    readonly afterTries: string
    /** The webhook behind the line, which can be sent again now, or an empty string. */
    readonly replayId: string
    readonly tries: ReadonlyArray<LogTryView>
    readonly facts: ReadonlyArray<LogFact>
    readonly parts: ReadonlyArray<LogPart>
}

/** The open job with its name. */
export interface LogOpenJob extends LogDetailView {
    readonly title: string
    /** The vendor and the job, under a head that names the failure. */
    readonly about: string
}
