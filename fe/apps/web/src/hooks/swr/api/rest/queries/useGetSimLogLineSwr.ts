import useSWR, { type SWRResponse } from "swr"
import { getLog } from "@/modules/api"
import { useShopScope } from "@/hooks/zustand/shop-scope"
import type { SimulationLogEntry } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_LOG_LINE_SWR_KEY = "GET_SIM_LOG_LINE_SWR_KEY"

/**
 * One line of the log by its id, whatever the filters and the chosen shop say: what a shared link names. A tab opened
 * for one shop asks for a line of that shop only. Nothing is read while the id is empty, and the answer is null when the
 * server has no such line to show.
 */
export const useGetSimLogLineSwr = (id: string): SWRResponse<SimulationLogEntry | null, Error> => {
    const { shop, isOnly, isReady } = useShopScope()
    return useSWR<SimulationLogEntry | null, Error>(
        id === "" || !isReady ? null : ([GET_SIM_LOG_LINE_SWR_KEY, id, isOnly, shop] as const),
        async () => {
            const page = await getLog({
                id,
                limit: 1,
                ...(isOnly && shop !== undefined ? { shop } : {}),
            })
            return page.entries.find((entry) => entry.id === id) ?? null
        },
    )
}
