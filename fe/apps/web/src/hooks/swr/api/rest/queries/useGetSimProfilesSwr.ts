import useSWR, { type SWRResponse } from "swr"
import { getProfiles } from "@/modules/api"
import type { SimulationProfile } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_PROFILES_SWR_KEY = "GET_SIM_PROFILES_SWR_KEY"

/** Every profile, read again every few seconds so one made on a vendor screen appears; not asked for a reader who may not see them. */
export const useGetSimProfilesSwr = (isNeeded: boolean): SWRResponse<ReadonlyArray<SimulationProfile>, Error> =>
    useSWR<ReadonlyArray<SimulationProfile>, Error>(isNeeded ? GET_SIM_PROFILES_SWR_KEY : null, () => getProfiles(), {
        refreshInterval: 3000,
    })
