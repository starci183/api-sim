"use client"

import { useTranslations } from "next-intl"
import { useEffect } from "react"
import { useSession } from "@/hooks/auth"
import { mapSlot, slotOfSwr } from "@/hooks/slot"
import { useDeleteSimStoryRunSwr, useGetSimStoriesSwr, useGetSimStoryRunsSwr, usePostSimStoryRunSwr } from "@/hooks/swr"
import type { StoryPlace } from "@/hooks/effects"
import { useBankStore } from "@/hooks/zustand/bank"
import { useDemoStoryStore } from "@/hooks/zustand/demo-story"
import { useShopScopeStore } from "@/hooks/zustand/shop-scope"
import type { VendorId } from "@/modules/config"
import { fitsTrade } from "@/modules/simulation"
import { previewScreenHref } from "@/modules/routes"
import type { DataSlot, StoryGroup, StoryRunView, StorySpeed } from "@/modules/types"
import { useCurrentProfile } from "./useCurrentProfile"
import { useProfiles } from "./useProfiles"
import { useShops } from "./useShops"
import { useShopTrade } from "./useShopTrade"
import { useSimulationWrite } from "./useSimulationWrite"
import { useStoryRun } from "./useStoryRun"
import { useStoryScene } from "./useStoryScene"
import { useStoryWords } from "./useStoryWords"

/** The demo stories as a screen shows them. */
export interface DemoStoriesRead {
    readonly slot: DataSlot<ReadonlyArray<StoryGroup>>
    /** The run on screen: the one that plays, or the one that just ended until the reader goes back to the list. */
    readonly run: StoryRunView | null
    /** The title of the run on screen, an empty string where none is; undefined until that has been read. */
    readonly shownRun: string | undefined
    /** The screen of the page's own vendor where the story goes on; null while it goes on elsewhere, or at a vendor with one screen. */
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
    const trade = useShopTrade()
    // the list of every story, in a tab opened for one shop, keeps to what that shop would live through
    const isForOne = useShopScopeStore((scope) => scope.only) !== null && vendor === undefined
    const stories = useGetSimStoriesSwr(useSession().status === "signed-in")
    const runs = useGetSimStoryRunsSwr(shop)
    const { profiles } = useProfiles()
    const { profile, choose } = useCurrentProfile()
    const { speed, keep, leave, setSpeed } = useDemoStoryStore()
    const { banks, choose: chooseBank } = useBankStore()
    const scene = useStoryScene()
    const played = useStoryRun()
    const post = usePostSimStoryRunSwr()
    const remove = useDeleteSimStoryRunSwr()
    const write = useSimulationWrite()

    // a run somebody else began stays on screen after its end too
    const playingId = played?.run.stage === "playing" ? played.run.id : undefined
    useEffect(() => {
        if (playingId !== undefined) keep(playingId)
    }, [playingId, keep])

    const play = async (id: string): Promise<void> => {
        if (shop === undefined) return
        const begun = await write({
            vendor: null,
            run: () => post.trigger({ story: id, shop, speed }),
            failed: t("failed"),
        })
        if (begun !== undefined) {
            // the customer pays with the bank chosen on this page
            const bank = banks[profile?.id ?? ""]
            if (bank !== undefined) chooseBank(begun.profile, bank)
            choose(begun.profile)
            keep(begun.id)
        }
        await runs.mutate()
    }
    const stop = async (id: string): Promise<void> => {
        await write({ vendor: null, run: () => remove.trigger(id), failed: t("stopFailed") })
        await runs.mutate()
    }
    const customer = profiles?.find(({ id }) => id === played?.run.profile)?.name ?? ""
    const isRead = stories.data !== undefined && runs.data !== undefined
    const hasTurn = scene !== null && scene.isNamed && scene.vendor === vendor
    const run = played === undefined ? null : words.runOf(played.story, played.run, customer)
    return {
        slot: mapSlot(slotOfSwr(stories), (read) =>
            words.groupsOf(isForOne ? read.filter((story) => fitsTrade(story, trade)) : read, vendor),
        ),
        run,
        shownRun: isRead ? (run?.title ?? "") : undefined,
        place:
            hasTurn && played !== undefined
                ? { key: `${played.run.id} ${scene.screen}`, href: previewScreenHref(scene.vendor, scene.screen) }
                : null,
        speed,
        isPending: post.isMutating || remove.isMutating,
        setSpeed,
        play: (id) => void play(id),
        again: () => {
            if (played !== undefined) void play(played.story.id)
        },
        stop: () => {
            if (played !== undefined) void stop(played.run.id)
        },
        leave,
        reload: () => void stories.mutate(),
    }
}
