import useSWR, { type SWRResponse } from "swr"
import { getStories } from "@/modules/api"
import type { DemoStory } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_STORIES_SWR_KEY = "GET_SIM_STORIES_SWR_KEY"

/** The demo stories; they change only with the server's code. */
export const useGetSimStoriesSwr = (isNeeded: boolean): SWRResponse<ReadonlyArray<DemoStory>, Error> =>
    useSWR<ReadonlyArray<DemoStory>, Error>(isNeeded ? GET_SIM_STORIES_SWR_KEY : null, () => getStories(), {
        revalidateOnFocus: false,
    })
