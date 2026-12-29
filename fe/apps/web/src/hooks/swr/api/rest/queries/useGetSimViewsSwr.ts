import useSWR, { type SWRResponse } from "swr"
import { getVendorView } from "@/modules/api"
import { useShopScope } from "@/hooks/zustand/shop-scope"
import type { SimulationVendorView } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_VIEWS_SWR_KEY = "GET_SIM_VIEWS_SWR_KEY"

/** The views of the named vendors together, for the deliveries behind the log lines; one that fails is left out. */
export const useGetSimViewsSwr = (
    vendors: ReadonlyArray<string>,
): SWRResponse<ReadonlyArray<SimulationVendorView>, Error> => {
    const { shop, isReady } = useShopScope()
    return useSWR<ReadonlyArray<SimulationVendorView>, Error>(
        isReady ? ([GET_SIM_VIEWS_SWR_KEY, vendors.join(","), shop ?? ""] as const) : null,
        async () => {
            const read = await Promise.allSettled(vendors.map((vendor) => getVendorView(vendor, { shop })))
            return read.flatMap((each) => (each.status === "fulfilled" ? [each.value] : []))
        },
        { refreshInterval: 1000 },
    )
}
