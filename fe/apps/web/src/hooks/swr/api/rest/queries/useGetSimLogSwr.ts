import { useState } from "react"
import useSWR, { unstable_serialize, useSWRConfig, type SWRResponse } from "swr"
import useSWRMutation from "swr/mutation"
import { getLog, readLogPage } from "@/modules/api"
import type { SimulationLogKind, SimulationLogPage, SimulationLogQuery } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_LOG_SWR_KEY = "GET_SIM_LOG_SWR_KEY"

/** How many lines one read asks for, and the screen keeps until older ones are asked for. */
const KEPT_LINES = 200

/** What the server narrows the lines by, beyond the vendor and the kind. */
export interface SimLogSearch {
    readonly query: string
    readonly isFailedOnly: boolean
}

/** The read of the log, and the way to the lines before the first one held. */
export type SimLogResponse = SWRResponse<SimulationLogPage, Error> & {
    /** False once the server has said that nothing older is left. */
    readonly hasOlder: boolean
    readonly isLoadingOlder: boolean
    readonly loadOlder: () => void
}

/** The number of the first line held, which the older ones stand before. */
interface OlderAsk {
    readonly arg: number
}

/** No search: every line of the vendor and the kind. */
const NO_SEARCH: SimLogSearch = { query: "", isFailedOnly: false }

/** What narrows every read under one key. */
const narrowedBy = (
    vendor: string | undefined,
    kind: SimulationLogKind | undefined,
    search: SimLogSearch,
): SimulationLogQuery => ({
    ...(vendor === undefined ? {} : { vendor }),
    ...(kind === undefined ? {} : { kind }),
    ...(search.query === "" ? {} : { q: search.query }),
    ...(search.isFailedOnly ? { failed: true } : {}),
    limit: KEPT_LINES,
})

/**
 * The log, read every second. The first read asks for the newest {@link KEPT_LINES}; each later one only for the lines
 * after the number the server last gave. A server whose number went back was reset, so the log is read again.
 */
export const useGetSimLogSwr = (
    vendor: string | undefined,
    kind: SimulationLogKind | undefined,
    search: SimLogSearch = NO_SEARCH,
): SimLogResponse => {
    const { cache } = useSWRConfig()
    const key = [GET_SIM_LOG_SWR_KEY, vendor ?? "all", kind ?? "all", search.query, search.isFailedOnly] as const
    const narrowed = narrowedBy(vendor, kind, search)
    const [exhaustedKey, setExhaustedKey] = useState("")
    // A failed read of older lines resolves to nothing: the lines held stay and the way to ask again stays with them.
    const olderRead = useSWRMutation(
        [...key, "older"],
        (_, { arg }: OlderAsk) => getLog({ ...narrowed, before: arg }),
        { throwOnError: false },
    )
    const read = async (): Promise<SimulationLogPage> => {
        const kept = readLogPage(cache.get(unstable_serialize(key))?.data)
        if (kept === undefined) return getLog(narrowed)
        const next = await getLog({ ...narrowed, after: kept.last })
        if (next.last < kept.last) return getLog(narrowed)
        const room = Math.max(KEPT_LINES, kept.entries.length)
        return { entries: [...kept.entries, ...next.entries].slice(-room), last: next.last }
    }
    const log = useSWR<SimulationLogPage, Error>(key, read, {
        refreshInterval: 1000,
        dedupingInterval: 500,
        keepPreviousData: true,
    })
    const first = log.data?.entries[0]?.sequence
    const loadOlder = async (before: number): Promise<void> => {
        const older = await olderRead.trigger(before).then((page): SimulationLogPage | undefined => page)
        if (older === undefined) return
        if (older.entries.length === 0) {
            setExhaustedKey(unstable_serialize(key))
            return
        }
        await log.mutate((page) => page && { entries: [...older.entries, ...page.entries], last: page.last }, {
            revalidate: false,
        })
    }
    return {
        ...log,
        hasOlder: (log.data?.entries.length ?? 0) >= KEPT_LINES && exhaustedKey !== unstable_serialize(key),
        isLoadingOlder: olderRead.isMutating,
        loadOlder: () => {
            if (first !== undefined) void loadOlder(first)
        },
    }
}
