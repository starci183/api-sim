import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { deleteStoryRun } from "@/modules/api"
import type { StoryRun } from "@/modules/types"

interface MutationOptions {
    readonly arg: string
}

/** The cache key of this write. */
export const DELETE_SIM_STORY_RUN_SWR_KEY = "DELETE_SIM_STORY_RUN_SWR_KEY"

/** Ends a run where it is. */
export const useDeleteSimStoryRunSwr = (): SWRMutationResponse<StoryRun, Error, string, string> =>
    useSWRMutation<StoryRun, Error, string, string>(
        DELETE_SIM_STORY_RUN_SWR_KEY,
        (_key: string, options: MutationOptions) => deleteStoryRun(options.arg),
    )
