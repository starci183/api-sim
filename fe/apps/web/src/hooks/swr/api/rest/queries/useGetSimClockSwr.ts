import useSWR, { type SWRResponse } from "swr"
import { getClock } from "@/modules/api"
import type { SimulationClock } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_CLOCK_SWR_KEY = "GET_SIM_CLOCK_SWR_KEY"

/** The simulated time, read again every second; not asked for where nothing shows it. */
export const useGetSimClockSwr = (isNeeded = true): SWRResponse<SimulationClock, Error> =>
    useSWR<SimulationClock, Error>(isNeeded ? GET_SIM_CLOCK_SWR_KEY : null, () => getClock(), { refreshInterval: 1000 })
