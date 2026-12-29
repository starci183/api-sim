import useSWR, { type SWRResponse } from "swr"
import { getVendorView } from "@/modules/api"
import type { SimulationVendorView } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_VENDOR_VIEW_SWR_KEY = "GET_SIM_VENDOR_VIEW_SWR_KEY"

/** One vendor's view, read again every second. */
export const useGetSimVendorViewSwr = (vendor: string): SWRResponse<SimulationVendorView, Error> =>
    useSWR<SimulationVendorView, Error>([GET_SIM_VENDOR_VIEW_SWR_KEY, vendor], () => getVendorView(vendor), {
        refreshInterval: 1000,
    })
