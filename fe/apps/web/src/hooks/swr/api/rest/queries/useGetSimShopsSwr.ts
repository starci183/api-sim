import useSWR, { type SWRResponse } from "swr"
import { getShops } from "@/modules/api"
import type { SimulationShop } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_SHOPS_SWR_KEY = "GET_SIM_SHOPS_SWR_KEY"

/** Every shop, read again every few seconds; not asked for a reader who may not see them. */
export const useGetSimShopsSwr = (isNeeded: boolean): SWRResponse<ReadonlyArray<SimulationShop>, Error> =>
    useSWR<ReadonlyArray<SimulationShop>, Error>(isNeeded ? GET_SIM_SHOPS_SWR_KEY : null, () => getShops(), {
        refreshInterval: 5000,
    })
