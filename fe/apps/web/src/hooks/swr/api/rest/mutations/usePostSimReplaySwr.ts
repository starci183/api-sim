import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postReplay } from "@/modules/api"

interface MutationOptions {
    readonly arg: string
}

/** The cache key of this write. */
export const POST_SIM_REPLAY_SWR_KEY = "POST_SIM_REPLAY_SWR_KEY"

/** Sends one webhook again. */
export const usePostSimReplaySwr = (): SWRMutationResponse<unknown, Error, string, string> =>
    useSWRMutation<unknown, Error, string, string>(POST_SIM_REPLAY_SWR_KEY, (_key: string, options: MutationOptions) =>
        postReplay(options.arg),
    )
