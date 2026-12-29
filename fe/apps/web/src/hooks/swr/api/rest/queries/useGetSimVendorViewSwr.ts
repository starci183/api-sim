import useSWR, { type SWRResponse } from "swr"
import { getVendorView } from "@/modules/api"
import type { SimulationVendorView } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_VENDOR_VIEW_SWR_KEY = "GET_SIM_VENDOR_VIEW_SWR_KEY"

/** One vendor's view, read again every second; not asked for by a phone that only shows a sample. */
export const useGetSimVendorViewSwr = (vendor: string, isNeeded = true): SWRResponse<SimulationVendorView, Error> =>
    useSWR<SimulationVendorView, Error>(
        isNeeded ? [GET_SIM_VENDOR_VIEW_SWR_KEY, vendor] : null,
        () => getVendorView(vendor),
        {
            refreshInterval: 1000,
        },
    )
