"use client"

import { mapSlot } from "@/hooks/slot"
import type { DataSlot, OverviewAttention, OverviewRow, OverviewStep } from "@/modules/types"
import { useOverview } from "./useOverview"
import { useOverviewAttention } from "./useOverviewAttention"
import { useOverviewRows } from "./useOverviewRows"
import { useOverviewSteps } from "./useOverviewSteps"

/** The table of real hosts as text to copy, and how many it holds. */
export interface OriginsText {
    readonly code: string
    readonly count: number
}

/** The overview as its screen draws it. */
export interface OverviewViewRead {
    readonly slot: DataSlot<ReadonlyArray<OverviewRow>>
    readonly attention: ReadonlyArray<OverviewAttention>
    /** Empty once all three are done, and while the reads wait. */
    readonly steps: ReadonlyArray<OverviewStep>
    /** The table of real hosts as text to copy, and how many it holds; nothing until it is read. */
    readonly origins: OriginsText | undefined
    readonly replay: (id: string) => void
    readonly restore: ReturnType<typeof useOverview>["restore"]
    readonly isReplaying: boolean
    readonly isRestoring: boolean
    readonly reload: () => void
}

/** Nothing to look at, while the reads wait or failed. */
const NO_ATTENTION: ReadonlyArray<OverviewAttention> = []

/** The vendors, what needs a look and the steps still open, in the reader's words. */
export const useOverviewView = (): OverviewViewRead => {
    const read = useOverview()
    const attentionOf = useOverviewAttention()
    const rowsOf = useOverviewRows()
    const stepsOf = useOverviewSteps()
    const attention = "items" in read.slot ? attentionOf(read.slot.items) : NO_ATTENTION
    const hasMainCommand = attention.some((each) => "replay" in each.command)
    return {
        slot: mapSlot(read.slot, rowsOf),
        attention,
        steps: stepsOf(read.progress, hasMainCommand),
        origins:
            read.origins === undefined
                ? undefined
                : { code: JSON.stringify(read.origins, null, 4), count: Object.keys(read.origins).length },
        replay: read.replay,
        restore: read.restore,
        isReplaying: read.isReplaying,
        isRestoring: read.isRestoring,
        reload: read.reload,
    }
}
