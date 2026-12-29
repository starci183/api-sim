import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { getWorld } from "@/modules/api"

interface MutationOptions {
    readonly arg: boolean
}

/** The cache key of this call. */
export const POST_SIM_WORLD_SAVE_SWR_KEY = "POST_SIM_WORLD_SAVE_SWR_KEY"

/** The present state as a world file, with the keys only when `true` is asked. */
export const usePostSimWorldSaveSwr = (): SWRMutationResponse<unknown, Error, string, boolean> =>
    useSWRMutation<unknown, Error, string, boolean>(
        POST_SIM_WORLD_SAVE_SWR_KEY,
        (_key: string, options: MutationOptions) => getWorld(options.arg),
    )
