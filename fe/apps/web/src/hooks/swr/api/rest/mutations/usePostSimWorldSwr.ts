import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postWorld } from "@/modules/api"
import type { WorldReport } from "@/modules/types"

interface MutationOptions {
    readonly arg: unknown
}

/** The cache key of this call. */
export const POST_SIM_WORLD_SWR_KEY = "POST_SIM_WORLD_SWR_KEY"

/** Loads a world file in place of everything. */
export const usePostSimWorldSwr = (): SWRMutationResponse<WorldReport, Error, string, unknown> =>
    useSWRMutation<WorldReport, Error, string, unknown>(
        POST_SIM_WORLD_SWR_KEY,
        (_key: string, options: MutationOptions) => postWorld(options.arg),
    )
