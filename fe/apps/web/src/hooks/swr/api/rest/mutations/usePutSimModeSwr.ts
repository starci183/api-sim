import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { putMode } from "@/modules/api"
import type { SimulationModeChange } from "@/modules/types"

/** What the write takes. */
interface ModeWrite {
    readonly vendor: string
    readonly change: SimulationModeChange
}

interface MutationOptions {
    readonly arg: ModeWrite
}

/** The cache key of this write. */
export const PUT_SIM_MODE_SWR_KEY = "PUT_SIM_MODE_SWR_KEY"

/** Sets how one vendor behaves. */
export const usePutSimModeSwr = (): SWRMutationResponse<unknown, Error, string, ModeWrite> =>
    useSWRMutation<unknown, Error, string, ModeWrite>(PUT_SIM_MODE_SWR_KEY, (_key: string, options: MutationOptions) =>
        putMode(options.arg.vendor, options.arg.change),
    )
