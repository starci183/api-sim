import useSWR, { type SWRResponse } from "swr"
import { getActions } from "@/modules/api"
import type { SimulationAction } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_ACTIONS_SWR_KEY = "GET_SIM_ACTIONS_SWR_KEY"

/** What a person can do at every vendor; it changes only with the server's code. */
export const useGetSimActionsSwr = (): SWRResponse<ReadonlyArray<SimulationAction>, Error> =>
    useSWR<ReadonlyArray<SimulationAction>, Error>(GET_SIM_ACTIONS_SWR_KEY, () => getActions(), {
        revalidateOnFocus: false,
    })
