import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { putApp } from "@/modules/api"
import type { SimulationAppChange } from "@/modules/types"

/** What the write takes. */
interface AppWrite {
    readonly vendor: string
    readonly change: SimulationAppChange
}

interface MutationOptions {
    readonly arg: AppWrite
}

/** The cache key of this write. */
export const PUT_SIM_APP_SWR_KEY = "PUT_SIM_APP_SWR_KEY"

/** Saves the webhook address and the values of one vendor. */
export const usePutSimAppSwr = (): SWRMutationResponse<unknown, Error, string, AppWrite> =>
    useSWRMutation<unknown, Error, string, AppWrite>(PUT_SIM_APP_SWR_KEY, (_key: string, options: MutationOptions) =>
        putApp(options.arg.vendor, options.arg.change),
    )
