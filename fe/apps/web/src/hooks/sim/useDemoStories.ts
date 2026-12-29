"use client"

import { useTranslations } from "next-intl"
import { useEffect } from "react"
import { useSession } from "@/hooks/auth"
import { mapSlot, slotOfSwr } from "@/hooks/slot"
import { useDeleteSimStoryRunSwr, useGetSimStoriesSwr, useGetSimStoryRunsSwr, usePostSimStoryRunSwr } from "@/hooks/swr"
import type { StoryPlace } from "@/hooks/effects"
import { useDemoStoryStore } from "@/hooks/zustand/demo-story"
import type { VendorId } from "@/modules/config"
import { previewScreenHref } from "@/modules/routes"
import type { DataSlot, StoryGroup, StoryRunView, StorySpeed } from "@/modules/types"
import { useCurrentProfile } from "./useCurrentProfile"
import { useProfiles } from "./useProfiles"
import { useShops } from "./useShops"
import { useSimulationWrite } from "./useSimulationWrite"
import { useStoryWords } from "./useStoryWords"

/** The demo stories as a screen shows them. */
export interface DemoStoriesRead {
    readonly slot: DataSlot<ReadonlyArray<StoryGroup>>
    /** The run on screen: the one that plays, or the one that just ended until the reader goes back to the list. */
    readonly run: StoryRunView | null
    /** Where the story goes on, at the vendor of the page; null when nothing plays there. */
    readonly place: StoryPlace | null
    readonly speed: StorySpeed
    readonly isPending: boolean
    readonly setSpeed: (speed: StorySpeed) => void
    readonly play: (story: string) => void
    readonly again: () => void
    readonly stop: () => void
    readonly leave: () => void
    readonly reload: () => void
}

/**
 * The demo stories of one vendor, or without one all of them, and the run at the shop on screen. A story has its own
 * customer, who becomes the person played, so that the phone shows the story.
 */
export const useDemoStories = (vendor: VendorId | undefined): DemoStoriesRead => {
    const t = useTranslations("workbench.stories")
    const words = useStoryWords()
    const shop = useShops().shop?.id
    const stories = useGetSimStoriesSwr(useSession().status === "signed-in")
    const runs = useGetSimStoryRunsSwr(shop)
    const { profiles } = useProfiles()
    const { choose } = useCurrentProfile()
    const { runId, speed, keep, leave, setSpeed } = useDemoStoryStore()
    const post = usePostSimStoryRunSwr()
    const remove = useDeleteSimStoryRunSwr()
    const write = useSimulationWrite()

    // one shop plays one story at a time, whoever began it
    const playing = runs.data?.find(({ stage }) => stage === "playing")
    const playingId = playing?.id
    useEffect(() => {
        if (playingId !== undefined) keep(playingId)
    }, [playingId, keep])

    const run = playing ?? runs.data?.find(({ id }) => id === runId)
    const story = stories.data?.find(({ id }) => id === run?.scenario)
    const play = async (id: string): Promise<void> => {
        if (shop === undefined) return
        const begun = await write({ run: () => post.trigger({ story: id, shop, speed }), failed: t("failed") })
        if (begun !== undefined) {
            choose(begun.profile)
            keep(begun.id)
        }
        await runs.mutate()
    }
    const stop = async (id: string): Promise<void> => {
        await write({ run: () => remove.trigger(id), failed: t("stopFailed") })
        await runs.mutate()
    }
    const customer = profiles?.find(({ id }) => id === run?.profile)?.name ?? ""
    const view = run === undefined || story === undefined ? null : words.runOf(story, run, customer, vendor)
    const screen = view?.screen ?? ""
    return {
        slot: mapSlot(slotOfSwr(stories), (read) => words.groupsOf(read, vendor)),
        run: view,
        place:
            run === undefined || vendor === undefined || screen === ""
                ? null
                : { key: `${run.id} ${screen}`, href: previewScreenHref(vendor, screen) },
        speed,
        isPending: post.isMutating || remove.isMutating,
        setSpeed,
        play: (id) => void play(id),
        again: () => {
            if (story !== undefined) void play(story.id)
        },
        stop: () => {
            if (run !== undefined) void stop(run.id)
        },
        leave,
        reload: () => void stories.mutate(),
    }
}
