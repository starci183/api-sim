import useSWR, { type SWRResponse } from "swr"
import { getProfiles } from "@/modules/api"
import type { SimulationProfile } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_PROFILES_SWR_KEY = "GET_SIM_PROFILES_SWR_KEY"

/** Every profile, read again every few seconds so one made on a vendor screen appears. */
export const useGetSimProfilesSwr = (): SWRResponse<ReadonlyArray<SimulationProfile>, Error> =>
    useSWR<ReadonlyArray<SimulationProfile>, Error>(GET_SIM_PROFILES_SWR_KEY, () => getProfiles(), {
        refreshInterval: 3000,
    })
