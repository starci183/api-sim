import useSWR, { type SWRResponse } from "swr"
import { getVendorView } from "@/modules/api"
import { useShopAccount } from "@/hooks/zustand/shop-scope"
import { connectionOf } from "@/modules/setup"
import type { SimulationVendorView } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_VENDOR_VIEW_SWR_KEY = "GET_SIM_VENDOR_VIEW_SWR_KEY"

/** One vendor's view at the shop on screen, read again every second; not asked for by a phone that only shows a sample. */
export const useGetSimVendorViewSwr = (vendor: string, isNeeded = true): SWRResponse<SimulationVendorView, Error> => {
    const picked = useShopAccount()
    const { shop, account } = connectionOf(vendor, picked.shop, picked.account)
    return useSWR<SimulationVendorView, Error>(
        isNeeded && picked.isReady ? ([GET_SIM_VENDOR_VIEW_SWR_KEY, vendor, shop ?? "", account ?? ""] as const) : null,
        () => getVendorView(vendor, { shop, account }),
        { refreshInterval: 1000 },
    )
}
