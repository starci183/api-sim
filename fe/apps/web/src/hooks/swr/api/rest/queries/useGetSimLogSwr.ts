import useSWR, { unstable_serialize, useSWRConfig, type SWRResponse } from "swr"
import { getLog, readLogPage } from "@/modules/api"
import type { SimulationLogKind, SimulationLogPage } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_LOG_SWR_KEY = "GET_SIM_LOG_SWR_KEY"

/** How many lines a screen keeps. */
const KEPT_LINES = 200

/**
 * The log, read every second: each read asks only for the lines after the last one in the cache and keeps the newest
 * {@link KEPT_LINES}. A server whose last number went back was reset, so the log is read again from the start.
 */
export const useGetSimLogSwr = (
    vendor: string | undefined,
    kind: SimulationLogKind | undefined,
): SWRResponse<SimulationLogPage, Error> => {
    const { cache } = useSWRConfig()
    const key = [GET_SIM_LOG_SWR_KEY, vendor ?? "all", kind ?? "all"] as const
    const read = async (): Promise<SimulationLogPage> => {
        const kept = readLogPage(cache.get(unstable_serialize(key))?.data)
        const narrowed = {
            ...(vendor === undefined ? {} : { vendor }),
            ...(kind === undefined ? {} : { kind }),
            limit: KEPT_LINES,
        }
        const after = kept?.entries.at(-1)?.sequence ?? kept?.last ?? 0
        const next = await getLog({ ...narrowed, after })
        if (kept === undefined) return next
        if (next.last < after) return getLog({ ...narrowed, after: 0 })
        return { entries: [...kept.entries, ...next.entries].slice(-KEPT_LINES), last: next.last }
    }
    return useSWR<SimulationLogPage, Error>(key, read, { refreshInterval: 1000, dedupingInterval: 500 })
}
