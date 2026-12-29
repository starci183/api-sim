import type { DemoStory, StoryOutcome, StoryRun, StoryText } from "@/modules/types"

/** One step a reader has to know of, and how it stands. */
export interface FollowedStep {
    /** Its place among all steps of the story. */
    readonly id: string
    /** A person does it, time passes, or the app is waited for. */
    readonly kind: "do" | "wait" | "expect"
    /** The vendor it happens at. */
    readonly vendor: string
    /** The screen of that vendor, where it has several. */
    readonly screen: string | null
    readonly title: StoryText
    readonly outcome: StoryOutcome
}

const WAITING: StoryOutcome = { stage: "waiting", durationMs: null, status: null, reason: null }

/** The steps of a story that have words. While a pause without words passes, the step after it is the one on its way. */
export const followedSteps = (story: DemoStory, run: StoryRun): ReadonlyArray<FollowedStep> => {
    const played = run.steps.findIndex(({ stage }) => stage === "running")
    const shown = story.steps.findIndex(({ title }, index) => played >= 0 && index >= played && title !== null)
    return story.steps.flatMap(({ kind, title, vendor, screen }, index) => {
        if (title === null) return []
        const outcome = run.steps[index] ?? WAITING
        const isShown = index === shown && run.stage === "playing"
        return [
            {
                id: String(index),
                kind,
                vendor,
                screen,
                title,
                outcome: isShown ? { ...outcome, stage: "running" } : outcome,
            },
        ]
    })
}

/** The step on its way; of a run that ended, the last one that came to something. */
export const currentStep = (steps: ReadonlyArray<FollowedStep>): FollowedStep | undefined =>
    steps.find(({ outcome }) => outcome.stage === "running") ??
    steps.findLast(({ outcome }) => outcome.stage !== "waiting") ??
    steps[0]

/** True once there is something to look at: the app did it, or a sample stands in its place. */
const isThere = ({ outcome }: FollowedStep): boolean => outcome.stage === "done" || outcome.reason === "sample"

/**
 * The screen of a vendor to look at now, or an empty string. It turns before a person does something there, and to what the app
 * does only once that is there: until then the last thing that happened is what one looks at.
 */
export const screenToWatch = (steps: ReadonlyArray<FollowedStep>, vendor: string | undefined): string =>
    steps.findLast(
        (step) =>
            step.vendor === vendor &&
            step.screen !== null &&
            (isThere(step) || (step.kind === "do" && step.outcome.stage === "running")),
    )?.screen ?? ""

/** The stories that reach a vendor: its own first, then those over several. */
export const storiesOf = (stories: ReadonlyArray<DemoStory>, vendor: string): ReadonlyArray<DemoStory> => [
    ...stories.filter((story) => story.vendor === vendor),
    ...stories.filter((story) => story.vendor !== vendor && story.vendors.includes(vendor)),
]
