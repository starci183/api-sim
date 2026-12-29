import useSWR, { type SWRResponse } from "swr"
import { getStoryRuns } from "@/modules/api"
import type { StoryRun } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_STORY_RUNS_SWR_KEY = "GET_SIM_STORY_RUNS_SWR_KEY"

/** The runs of demo stories at one shop, the newest first; nothing is asked before the shop is known. */
export const useGetSimStoryRunsSwr = (shop: string | undefined): SWRResponse<ReadonlyArray<StoryRun>, Error> =>
    useSWR<ReadonlyArray<StoryRun>, Error>(
        shop === undefined ? null : ([GET_SIM_STORY_RUNS_SWR_KEY, shop] as const),
        () => getStoryRuns(shop ?? ""),
    )
