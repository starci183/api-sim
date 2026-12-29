import useSWR, { type SWRResponse } from "swr"
import { getClock } from "@/modules/api"
import type { SimulationClock } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_CLOCK_SWR_KEY = "GET_SIM_CLOCK_SWR_KEY"

/** The simulated time, read again every second. */
export const useGetSimClockSwr = (): SWRResponse<SimulationClock, Error> =>
    useSWR<SimulationClock, Error>(GET_SIM_CLOCK_SWR_KEY, () => getClock(), { refreshInterval: 1000 })
