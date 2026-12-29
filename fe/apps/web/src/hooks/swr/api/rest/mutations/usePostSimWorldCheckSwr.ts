import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postWorldCheck } from "@/modules/api"
import type { WorldReport } from "@/modules/types"

interface MutationOptions {
    readonly arg: unknown
}

/** The cache key of this call. */
export const POST_SIM_WORLD_CHECK_SWR_KEY = "POST_SIM_WORLD_CHECK_SWR_KEY"

/** Reads a world file and changes nothing. */
export const usePostSimWorldCheckSwr = (): SWRMutationResponse<WorldReport, Error, string, unknown> =>
    useSWRMutation<WorldReport, Error, string, unknown>(
        POST_SIM_WORLD_CHECK_SWR_KEY,
        (_key: string, options: MutationOptions) => postWorldCheck(options.arg),
    )
