import { useState } from "react"
import useSWR, { unstable_serialize, useSWRConfig, type SWRResponse } from "swr"
import useSWRMutation from "swr/mutation"
import { getLog, readLogPage } from "@/modules/api"
import { joinedPage } from "@/modules/simulation"
import { useShopScope } from "@/hooks/zustand/shop-scope"
import { useGetSimViewerSwr } from "./useGetSimViewerSwr"
import type { SimulationLogKind, SimulationLogPage, SimulationLogQuery } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_LOG_SWR_KEY = "GET_SIM_LOG_SWR_KEY"

/** How many lines one read asks for, and the screen keeps until older ones are asked for. */
const KEPT_LINES = 200

/** What the server narrows the lines by, beyond the vendor and the kind. */
export interface SimLogSearch {
    readonly query: string
    readonly isFailedOnly: boolean
    /**
     * The log page shows every shop where everybody has the same ones; a part about one shop leaves this out. The one-shop
     * mode never does, nor an installation where each person has their own.
     */
    readonly isEveryShop?: boolean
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
    shop: string | undefined,
    vendor: string | undefined,
    kind: SimulationLogKind | undefined,
    search: SimLogSearch,
): SimulationLogQuery => ({
    ...(shop === undefined ? {} : { shop }),
    ...(vendor === undefined ? {} : { vendor }),
    ...(kind === undefined ? {} : { kind }),
    ...(search.query === "" ? {} : { q: search.query }),
    ...(search.isFailedOnly ? { failed: true } : {}),
    limit: KEPT_LINES,
})

/**
 * The log. The first read asks for the newest {@link KEPT_LINES}; each later one only for the lines
 * after the number the server last gave. A server that started anew counts from the beginning, so the log is read again.
 */
export const useGetSimLogSwr = (
    vendor: string | undefined,
    kind: SimulationLogKind | undefined,
    search: SimLogSearch = NO_SEARCH,
): SimLogResponse => {
    const { cache } = useSWRConfig()
    const scope = useShopScope()
    const isAsking = search.isEveryShop === true && !scope.isOnly
    const viewer = useGetSimViewerSwr(isAsking)
    const shop = isAsking && viewer.data?.isShared === true ? undefined : scope.shop
    const key = [
        GET_SIM_LOG_SWR_KEY,
        vendor ?? "all",
        kind ?? "all",
        search.query,
        search.isFailedOnly,
        shop ?? "",
    ] as const
    const narrowed = narrowedBy(shop, vendor, kind, search)
    const [exhausted, setExhausted] = useState("")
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
        return joinedPage(kept, next, KEPT_LINES) ?? getLog(narrowed)
    }
    const log = useSWR<SimulationLogPage, Error>(scope.isReady && !viewer.isLoading ? key : null, read, {
        keepPreviousData: true,
    })
    const first = log.data?.entries[0]?.sequence
    // what was asked and of which start of the API: nothing older there says nothing of the next start
    const asked = `${log.data?.run ?? ""} ${unstable_serialize(key)}`
    const loadOlder = async (before: number): Promise<void> => {
        const older = await olderRead.trigger(before).then((page): SimulationLogPage | undefined => page)
        if (older === undefined) return
        if (older.entries.length === 0) {
            setExhausted(asked)
            return
        }
        // lines of another start of the API do not stand before these; the next read brings the log of the new start
        const withOlder = (page: SimulationLogPage | undefined): SimulationLogPage | undefined =>
            page?.run === older.run ? page && { ...page, entries: [...older.entries, ...page.entries] } : page
        await log.mutate(withOlder, { revalidate: false })
    }
    return {
        ...log,
        hasOlder: (log.data?.entries.length ?? 0) >= KEPT_LINES && exhausted !== asked,
        isLoadingOlder: olderRead.isMutating,
        loadOlder: () => {
            if (first !== undefined) void loadOlder(first)
        },
    }
}
