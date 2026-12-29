import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { putRetrySpeed } from "@/modules/api"
import type { SimulationRetrySpeed } from "@/modules/types"

/** What the write takes. */
interface SpeedWrite {
    readonly vendor: string
    readonly speed: SimulationRetrySpeed
}

interface MutationOptions {
    readonly arg: SpeedWrite
}

/** The cache key of this write. */
export const PUT_SIM_RETRY_SPEED_SWR_KEY = "PUT_SIM_RETRY_SPEED_SWR_KEY"

/** Sets the speed of one vendor's webhook retries. */
export const usePutSimRetrySpeedSwr = (): SWRMutationResponse<unknown, Error, string, SpeedWrite> =>
    useSWRMutation<unknown, Error, string, SpeedWrite>(
        PUT_SIM_RETRY_SPEED_SWR_KEY,
        (_key: string, options: MutationOptions) => putRetrySpeed(options.arg.vendor, options.arg.speed),
    )
