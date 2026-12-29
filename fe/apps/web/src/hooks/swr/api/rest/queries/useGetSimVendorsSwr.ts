import useSWR, { type SWRResponse } from "swr"
import { getVendors } from "@/modules/api"
import type { SimulationVendorSummary } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_VENDORS_SWR_KEY = "GET_SIM_VENDORS_SWR_KEY"

/** The five vendors, read again every second. */
export const useGetSimVendorsSwr = (): SWRResponse<ReadonlyArray<SimulationVendorSummary>, Error> =>
    useSWR<ReadonlyArray<SimulationVendorSummary>, Error>(GET_SIM_VENDORS_SWR_KEY, () => getVendors(), {
        refreshInterval: 1000,
    })
