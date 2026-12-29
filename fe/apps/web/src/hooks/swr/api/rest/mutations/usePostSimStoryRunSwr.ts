import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postStoryRun } from "@/modules/api"
import type { StoryRun, StorySpeed } from "@/modules/types"

/** Which story begins, where and how fast. */
export interface StoryStart {
    readonly story: string
    readonly shop: string
    readonly speed: StorySpeed
}

interface MutationOptions {
    readonly arg: StoryStart
}

/** The cache key of this write. */
export const POST_SIM_STORY_RUN_SWR_KEY = "POST_SIM_STORY_RUN_SWR_KEY"

/** Begins a demo story. */
export const usePostSimStoryRunSwr = (): SWRMutationResponse<StoryRun, Error, string, StoryStart> =>
    useSWRMutation<StoryRun, Error, string, StoryStart>(
        POST_SIM_STORY_RUN_SWR_KEY,
        (_key: string, { arg }: MutationOptions) => postStoryRun(arg.story, arg.shop, arg.speed),
    )
