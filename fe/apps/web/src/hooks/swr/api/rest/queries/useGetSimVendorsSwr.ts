import useSWR, { type SWRResponse } from "swr"
import { getVendors } from "@/modules/api"
import { useShopScope } from "@/hooks/zustand/shop-scope"
import type { SimulationVendorSummary } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_VENDORS_SWR_KEY = "GET_SIM_VENDORS_SWR_KEY"

/** The six vendors of the shop on screen, read again every second; a part that is not on screen passes `false` and reads nothing. */
export const useGetSimVendorsSwr = (isNeeded = true): SWRResponse<ReadonlyArray<SimulationVendorSummary>, Error> => {
    const { shop, isReady } = useShopScope()
    return useSWR<ReadonlyArray<SimulationVendorSummary>, Error>(
        isNeeded && isReady ? ([GET_SIM_VENDORS_SWR_KEY, shop ?? ""] as const) : null,
        () => getVendors(shop),
        { refreshInterval: 1000 },
    )
}
