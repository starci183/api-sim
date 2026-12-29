import useSWR, { type SWRResponse } from "swr"
import { getClock } from "@/modules/api"
import type { SimulationClock } from "@/modules/types"

/** The simulated time as it was read, and how far it is ahead of this computer's own. */
export interface ReadClock extends SimulationClock {
    readonly aheadMs: number
}

/** The cache key of this read. */
export const GET_SIM_CLOCK_SWR_KEY = "GET_SIM_CLOCK_SWR_KEY"

/** The simulated time at the moment it was read; not asked for where nothing shows it. */
export const useGetSimClockSwr = (isNeeded = true): SWRResponse<ReadClock, Error> =>
    useSWR<ReadClock, Error>(isNeeded ? GET_SIM_CLOCK_SWR_KEY : null, async () => {
        const clock = await getClock()
        return { ...clock, aheadMs: Date.parse(clock.now) - Date.now() }
    })
