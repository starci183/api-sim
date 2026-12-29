import useSWR, { type SWRResponse } from "swr"
import { getShops } from "@/modules/api"
import type { Shop } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_SHOPS_SWR_KEY = "GET_SIM_SHOPS_SWR_KEY"

/** Every shop, the first one first. */
export const useGetSimShopsSwr = (isNeeded = true): SWRResponse<ReadonlyArray<Shop>, Error> =>
    useSWR<ReadonlyArray<Shop>, Error>(isNeeded ? GET_SIM_SHOPS_SWR_KEY : null, () => getShops())
