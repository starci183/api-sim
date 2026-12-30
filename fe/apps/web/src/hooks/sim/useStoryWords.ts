"use client"

import { useFormatter, useLocale, useTranslations } from "next-intl"
import { VENDOR_IDS, VENDORS, type VendorId } from "@/modules/config"
import { currentStep, followedSteps, storiesOf, type FollowedStep } from "@/modules/simulation"
import type {
    DemoStory,
    StoryGroup,
    StoryOutcome,
    StoryReason,
    StoryRun,
    StoryRunView,
    StoryStepView,
    StoryText,
} from "@/modules/types"

/** The words of the demo stories, in the reader's language. */
export interface StoryWords {
    /** The stories of one vendor under one name, or without one every story, vendor by vendor. */
    readonly groupsOf: (stories: ReadonlyArray<DemoStory>, vendor: VendorId | undefined) => ReadonlyArray<StoryGroup>
    /** One playing, step by step. */
    readonly runOf: (story: DemoStory, run: StoryRun, customer: string) => StoryRunView
}

/** The look of each stage in the row of steps. */
const STATES = {
    waiting: "upcoming",
    running: "running",
    done: "complete",
    missed: "error",
    unconnected: "paused",
} as const

/** The words of each reason the app did not do a step. */
const REASONS = {
    "no-answer": "noAnswer",
    "app-error": "appSilent",
    "no-failure": "noFailure",
    "not-sent": "notSent",
    "nothing-there": "nothingThere",
    refused: "refused",
    sample: "sample",
} as const satisfies Readonly<Record<StoryReason, string>>

const SECOND_MS = 1000

/** Names the stories, their steps and what came of them. */
export const useStoryWords = (): StoryWords => {
    const t = useTranslations("workbench.stories")
    const format = useFormatter()
    const isVietnamese = useLocale() === "vi"
    const said = (text: StoryText): string => (isVietnamese ? text.vi : text.en)

    const noteOf = ({ stage, reason, status }: StoryOutcome): string => {
        if (reason === "app-error" && status !== null) return t("notes.appError", { status: String(status) })
        if (reason !== null) return t(`notes.${REASONS[reason]}`)
        return stage === "unconnected" ? t("notes.unconnected") : ""
    }
    const tookOf = (durationMs: number): string =>
        durationMs < SECOND_MS
            ? t("ms", { ms: Math.round(durationMs) })
            : t("seconds", { seconds: format.number(durationMs / SECOND_MS, { maximumFractionDigits: 1 }) })
    const stepOf = (story: DemoStory, { id, title, outcome }: FollowedStep): StoryStepView => ({
        id,
        label: said(title),
        state: STATES[outcome.stage],
        note: noteOf(outcome),
        // what a person does takes no time worth telling; the app's time is what one looks for
        took:
            outcome.durationMs === null || story.steps[Number(id)]?.kind !== "expect" ? "" : tookOf(outcome.durationMs),
    })
    const groupOf = (
        id: string,
        title: string,
        vendor: VendorId | null,
        stories: ReadonlyArray<DemoStory>,
    ): StoryGroup => ({
        id,
        title,
        vendor,
        rows: stories.map((story) => ({
            id: story.id,
            title: said(story.title),
            length: t("length", { count: story.steps.filter((step) => step.title !== null).length }),
            play: t("play", { story: said(story.title) }),
        })),
    })
    return {
        groupsOf: (stories, vendor) =>
            (vendor === undefined
                ? [
                      groupOf("across", t("across"), null, storiesOf(stories, "across")),
                      ...VENDOR_IDS.map((id) =>
                          groupOf(
                              id,
                              VENDORS[id].name,
                              id,
                              stories.filter((story) => story.vendor === id),
                          ),
                      ),
                  ]
                : [groupOf(vendor, t("title"), null, storiesOf(stories, vendor))]
            ).filter(({ rows }) => rows.length > 0),
        runOf: (story, run, customer) => {
            const steps = followedSteps(story, run)
            return {
                title: said(story.title),
                customer: customer === "" ? "" : t("customer", { name: customer }),
                ending: run.stage === "playing" ? "" : t(`endings.${run.stage}`),
                isPlaying: run.stage === "playing",
                steps: steps.map((step) => stepOf(story, step)),
                currentId: currentStep(steps)?.id ?? "",
            }
        },
    }
}
