import type { DataSlot, SlotLabels } from "./slot"

/** One access key as its owner sees it, by the contract of `GET /mcp-keys`; never its secret. */
export interface McpKey {
    readonly id: string
    readonly name: string
    readonly createdAt: string
    readonly lastUsedAt: string | null
    readonly revokedAt: string | null
    readonly expiresAt: string | null
}

/** A key just made: the only answer that holds the key text. */
export interface CreatedMcpKey extends McpKey {
    readonly key: string
}

/** A page of keys, the newest first. */
export interface McpKeyPage {
    readonly items: ReadonlyArray<McpKey>
    readonly nextCursor: string | null
}

/** The plain yes of a revocation. */
export interface McpKeyRevoked {
    readonly status: "ok"
}

/** The head of the page under its title. */
export interface McpHeadView {
    readonly lead: string
    readonly makeLabel: string
    /** The line about the shared data, or why no key can be made. */
    readonly note: string
    /** True when the account is full: the note then is the reason and reads in full ink. */
    readonly isFull: boolean
    readonly isDisabled: boolean
    /** False on a phone, where the command is pinned to the bottom edge. */
    readonly hasCommand: boolean
}

/** The words around the setup texts. */
export interface McpSetupWords {
    readonly title: string
    readonly tabs: string
    readonly copyConfig: string
    readonly copy: string
    readonly copied: string
    readonly copyError: string
    readonly address: string
    readonly header: string
    readonly copyAddress: string
    readonly copyHeader: string
}

/** One AI program in the tabs. */
export interface McpClientTab {
    readonly id: string
    readonly label: string
}

/** The two values of a program without a setup text of its own. */
export interface McpSetupFields {
    readonly url: string
    readonly authorization: string
}

/** One program's setup, as it stands. */
export interface McpSetupView {
    readonly words: McpSetupWords
    readonly tabs: ReadonlyArray<McpClientTab>
    readonly client: string
    /** How to use the text of the picked program. */
    readonly hint: string
    readonly text: string
    /** `null` for a program with a setup text of its own. */
    readonly fields: McpSetupFields | null
    /** Whether the code box copies by itself; the once-only view and a phone have their own button. */
    readonly isCopyable: boolean
    /** The label of the button under the box on a phone, or an empty string where there is none. */
    readonly phoneCopy: string
}

/** One key as the list draws it. */
export interface McpKeyRow {
    readonly id: string
    readonly name: string
    readonly created: string
    /** ISO instant of the last use, or `null` when never used. */
    readonly lastUsedAt: string | null
    readonly expires: string
}

/** The column names of the list. */
export interface McpKeysWords {
    readonly title: string
    readonly name: string
    readonly created: string
    readonly lastUsed: string
    readonly expires: string
    readonly actions: string
    readonly never: string
    readonly revoke: string
}

/** The region of the keys. */
export interface McpKeysView {
    readonly slot: DataSlot<ReadonlyArray<McpKeyRow>>
    readonly labels: SlotLabels
    /** What still holds while the list cannot be read. */
    readonly failedDescription: string
    readonly words: McpKeysWords
    readonly locale: string
    /** How many of the allowed keys are held, when the account is full; else empty. */
    readonly meta: string
}

/** One sentence to say to the assistant. */
export interface McpPrompt {
    readonly id: string
    readonly text: string
}

/** The sample sentences. */
export interface McpPromptsView {
    readonly title: string
    readonly copyLabel: string
    readonly copiedLabel: string
    readonly items: ReadonlyArray<McpPrompt>
    /** The sentence just copied, or an empty string. */
    readonly copiedId: string
}

/** One tool of the server, in words. */
export interface McpToolLine {
    readonly id: string
    readonly does: string
}

/** The fold that lists the tools of the server. */
export interface McpToolsView {
    readonly title: string
    readonly summary: string
    readonly items: ReadonlyArray<McpToolLine>
}

/** One step of the first run. */
export interface McpStep {
    readonly id: string
    readonly label: string
    readonly description: string
}

/** The first-run notice. */
export interface McpFirstRunView {
    readonly title: string
    readonly description: string
    readonly steps: ReadonlyArray<McpStep>
}

/** The words of the once-only view. */
export interface McpRevealWords {
    readonly title: string
    /** The sentence about the key, before its strong part. */
    readonly before: string
    /** "shown only once". */
    readonly once: string
    readonly after: string
    readonly copyConfig: string
    /** Says how the last copy of the key alone went, else offers it. */
    readonly copyKey: string
    readonly close: string
    /** Why the last copy did not happen, or an empty string. */
    readonly failed: string
}

/** The words of the view after the copy. */
export interface McpCopiedView {
    readonly title: string
    readonly body: string
    /** Where to paste, and the lead into the sentence to say. */
    readonly paste: string
    readonly prompt: string
    readonly copyPrompt: string
    readonly promptCopied: string
    readonly done: string
    readonly again: string
    readonly isPromptCopied: boolean
}

/** The dialog that names a new key. */
export interface McpDialogView {
    readonly isOpen: boolean
    readonly title: string
    readonly label: string
    readonly placeholder: string
    readonly name: string
    readonly errorMessage: string
    /** Why the server refused, or an empty string. */
    readonly problem: string
    readonly cancel: string
    readonly submit: string
    readonly close: string
    readonly isPending: boolean
}

/** The question before a key is revoked. */
export interface McpRevokeView {
    readonly isOpen: boolean
    readonly title: string
    readonly description: string
    /** ISO instant of the key's last use, or an empty string when the description says it all. */
    readonly lastUsedAt: string
    readonly afterTime: string
    readonly locale: string
    readonly problem: string
    readonly keep: string
    readonly confirm: string
}

/** The question before the once-only view is closed with nothing copied. */
export interface McpLeaveView {
    readonly isOpen: boolean
    readonly title: string
    readonly description: string
    readonly stay: string
    readonly confirm: string
}
