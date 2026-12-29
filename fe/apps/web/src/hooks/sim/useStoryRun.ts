"use client"

import { useSession } from "@/hooks/auth"
import { useGetSimStoriesSwr, useGetSimStoryRunsSwr } from "@/hooks/swr"
import { useDemoStoryStore } from "@/hooks/zustand/demo-story"
import type { DemoStory, StoryRun } from "@/modules/types"
import { useShops } from "./useShops"

/** The run on screen, with the story it plays. */
export interface StoryOnScreen {
    readonly story: DemoStory
    readonly run: StoryRun
}

/**
 * The run at the shop on screen: the one that plays, whoever began it, or the one that ended until the reader goes back to the
 * list. Nothing for a guest, who has no shop to play one at.
 */
export const useStoryRun = (): StoryOnScreen | undefined => {
    const shop = useShops().shop?.id
    const stories = useGetSimStoriesSwr(useSession().status === "signed-in")
    const runs = useGetSimStoryRunsSwr(shop)
    const runId = useDemoStoryStore((state) => state.runId)
    const run = runs.data?.find(({ stage }) => stage === "playing") ?? runs.data?.find(({ id }) => id === runId)
    const story = stories.data?.find(({ id }) => id === run?.scenario)
    return run === undefined || story === undefined ? undefined : { story, run }
}
