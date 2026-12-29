import useSWR, { type SWRResponse } from "swr"
import { getVendors } from "@/modules/api"
import type { SimulationVendorSummary } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_VENDORS_SWR_KEY = "GET_SIM_VENDORS_SWR_KEY"

/** The five vendors, read again every second; a part that is not on screen passes `false` and reads nothing. */
export const useGetSimVendorsSwr = (isNeeded = true): SWRResponse<ReadonlyArray<SimulationVendorSummary>, Error> =>
    useSWR<ReadonlyArray<SimulationVendorSummary>, Error>(
        isNeeded ? GET_SIM_VENDORS_SWR_KEY : null,
        () => getVendors(),
        {
            refreshInterval: 1000,
        },
    )
