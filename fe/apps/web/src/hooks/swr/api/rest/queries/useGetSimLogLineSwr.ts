import useSWR, { type SWRResponse } from "swr"
import { getLog } from "@/modules/api"
import { useShopScope } from "@/hooks/zustand/shop-scope"
import type { SimulationLogEntry } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_LOG_LINE_SWR_KEY = "GET_SIM_LOG_LINE_SWR_KEY"

/**
 * One line of the log by its number, whatever the filters say: what a shared link names. Nothing is read while the
 * number is 0, and the answer is null when the server no longer has the line.
 */
export const useGetSimLogLineSwr = (sequence: number): SWRResponse<SimulationLogEntry | null, Error> => {
    const { shop, isOnly, isReady } = useShopScope()
    const narrow = isOnly && shop !== undefined ? { shop } : {}
    return useSWR<SimulationLogEntry | null, Error>(
        sequence === 0 || !isReady ? null : ([GET_SIM_LOG_LINE_SWR_KEY, sequence, shop ?? "", isOnly] as const),
        async () => {
            const page = await getLog({ after: sequence - 1, limit: 1, ...narrow })
            return page.entries.find((entry) => entry.sequence === sequence) ?? null
        },
    )
}
