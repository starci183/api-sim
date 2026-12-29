import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postReset } from "@/modules/api"

interface MutationOptions {
    readonly arg: string
}

/** The cache key of this write. */
export const POST_SIM_RESET_SWR_KEY = "POST_SIM_RESET_SWR_KEY"

/** Puts one vendor back to its first state. */
export const usePostSimResetSwr = (): SWRMutationResponse<unknown, Error, string, string> =>
    useSWRMutation<unknown, Error, string, string>(POST_SIM_RESET_SWR_KEY, (_key: string, options: MutationOptions) =>
        postReset(options.arg),
    )
