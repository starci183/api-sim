"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useSession } from "@/hooks/auth"
import { useFocusHome, useFollowStoryEffect } from "@/hooks/effects"
import { useDemoStories } from "@/hooks/sim"
import { useSlotLabels } from "@/hooks/slot"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import type { VendorId } from "@/modules/config"
import { DemoStoriesBase } from "./component"

type DemoStoriesProps = {
    /** The vendor whose stories stand here; every vendor's when left out. */
    readonly vendor?: VendorId
    /** Only the run, or only the list, for a page that keeps them apart; both when left out. */
    readonly part?: "run" | "list"
    /** This one stands on the page where the run is watched: it turns the page as the run goes. */
    readonly follows?: boolean
}

/** Real situations at the vendors, each played with one press. A guest, who has no shop to play them at, sees none. */
export const DemoStories = (props: DemoStoriesProps): ReactElement | null => {
    const t = useTranslations("workbench.stories")
    const labelsOf = useSlotLabels()
    const isSignedIn = useSession().status === "signed-in"
    const stories = useDemoStories(props.vendor)
    const { pane, close } = usePreviewPaneStore()
    const title = t("title")
    // the button pressed goes away with the list: the reader goes on at the run, and back at the list
    useFocusHome(stories.shownRun, title)
    // one of the parts turns the page: the run at the side is there on every vendor page. The enlarged phone changes in place
    useFollowStoryEffect((props.part === "run" || props.follows === true) && pane !== "zoom" ? stories.place : null)
    // on a phone the list stands over the chat, where the story is about to appear
    const uncover = (): void => {
        if (pane === "traffic") close()
    }
    if (!isSignedIn) return null
    return (
        <DemoStoriesBase
            props={{
                words: {
                    title,
                    speed: t("speed"),
                    speeds: { 1: t("speeds.normal"), 3: t("speeds.fast") },
                    stop: t("stop"),
                    again: t("again"),
                    back: t("back"),
                    states: {
                        complete: t("states.complete"),
                        running: t("states.running"),
                        upcoming: t("states.upcoming"),
                        error: t("states.error"),
                        paused: t("states.paused"),
                    },
                },
                groups: stories.slot,
                labels: labelsOf(t("empty")),
                run: stories.run,
                speed: stories.speed,
                isPending: stories.isPending,
                isEvery: props.vendor === undefined,
                part: props.part ?? "both",
            }}
            on={{
                play: (story) => {
                    uncover()
                    stories.play(story)
                },
                stop: stories.stop,
                again: () => {
                    uncover()
                    stories.again()
                },
                back: stories.leave,
                speed: stories.setSpeed,
                retry: stories.reload,
            }}
        />
    )
}
