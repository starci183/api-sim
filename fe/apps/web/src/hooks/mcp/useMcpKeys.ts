"use client"

import { slotOfSwr } from "@/hooks/slot"
import { useGetMcpKeysSwr } from "@/hooks/swr"
import type { DataSlot, McpKey } from "@/modules/types"

/** The reader's working access keys. */
export interface McpKeysRead {
    readonly slot: DataSlot<ReadonlyArray<McpKey>>
    readonly reload: () => void
}

/** The reader's access keys that still work. */
export const useMcpKeys = (): McpKeysRead => {
    const read = useGetMcpKeysSwr()
    return { slot: slotOfSwr(read), reload: () => void read.mutate() }
}
