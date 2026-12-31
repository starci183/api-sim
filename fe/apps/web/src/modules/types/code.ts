import type { CodeBlockToken } from "@starci/grammar/common"

/** A text a page shows as code: what it is called and written in, where that is known. */
export interface CodeText {
    readonly code: string
    /** The id of a block of the log, which tells headers from a body. */
    readonly id?: string
    readonly language?: string
}

/** The colours of each text that has them, one list of words per line, by the text itself. */
export type CodeColours = Readonly<Partial<Record<string, ReadonlyArray<ReadonlyArray<CodeBlockToken>>>>>
