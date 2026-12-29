import useSWR, { type SWRResponse } from "swr"
import { getShops } from "@/modules/api"
import { useShopScopeStore } from "@/hooks/zustand/shop-scope"
import type { Shop } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_SHOPS_SWR_KEY = "GET_SIM_SHOPS_SWR_KEY"

/**
 * The shops, read again every three seconds; in the one-shop mode that one alone is asked for. A part that is not on
 * screen passes `false` and reads nothing.
 */
export const useGetSimShopsSwr = (isNeeded = true): SWRResponse<ReadonlyArray<Shop>, Error> => {
    const only = useShopScopeStore((scope) => scope.only)
    return useSWR<ReadonlyArray<Shop>, Error>(
        isNeeded ? ([GET_SIM_SHOPS_SWR_KEY, only ?? ""] as const) : null,
        () => getShops(only ?? undefined),
        { refreshInterval: 3000 },
    )
}
