import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postClock } from "@/modules/api"
import type { SimulationClock, SimulationClockMove } from "@/modules/types"

interface MutationOptions {
    readonly arg: SimulationClockMove
}

/** The cache key of this write. */
export const POST_SIM_CLOCK_SWR_KEY = "POST_SIM_CLOCK_SWR_KEY"

/** Moves or restores the simulated clock. */
export const usePostSimClockSwr = (): SWRMutationResponse<SimulationClock, Error, string, SimulationClockMove> =>
    useSWRMutation<SimulationClock, Error, string, SimulationClockMove>(
        POST_SIM_CLOCK_SWR_KEY,
        (_key: string, options: MutationOptions) => postClock(options.arg),
    )
