import type { DemoStory, StoryOutcome, StoryRun, StoryText, StoryTransfer } from "@/modules/types"

/** One step a reader has to know of, and how it stands. */
export interface FollowedStep {
    /** Its place among all steps of the story. */
    readonly id: string
    readonly title: StoryText
    readonly outcome: StoryOutcome
}

const WAITING: StoryOutcome = { stage: "waiting", durationMs: null, status: null, reason: null, payment: null }

/** The steps of a story that have words. While a pause without words passes, the step after it is the one on its way. */
export const followedSteps = (story: DemoStory, run: StoryRun): ReadonlyArray<FollowedStep> => {
    const played = run.steps.findIndex(({ stage }) => stage === "running")
    const shown = story.steps.findIndex(({ title }, index) => played >= 0 && index >= played && title !== null)
    return story.steps.flatMap(({ title }, index) => {
        if (title === null) return []
        const outcome = run.steps[index] ?? WAITING
        const isShown = index === shown && run.stage === "playing"
        return [
            {
                id: String(index),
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

/** Where something of a story is seen: the vendor, and the screen of it that the story names. */
interface SeenAt {
    readonly vendor: string
    readonly screen: string | null
}

/** One step with what came of it. */
interface PlayedStep extends SeenAt {
    readonly kind: "do" | "wait" | "expect"
    readonly outcome: StoryOutcome
}

/**
 * True once a step is what one looks at. It turns before a person does something there, and to what the app does only once that
 * is there: until then the last thing that happened is what one looks at.
 */
const isSeen = ({ kind, outcome }: PlayedStep): boolean =>
    outcome.stage === "done" || outcome.reason === "sample" || (kind !== "expect" && outcome.stage === "running")

/** The screen of a pause: the one its vendor shows already, or the one of the step the pause leads to. */
const screenOfPause = (steps: ReadonlyArray<PlayedStep>, index: number): string | null => {
    const vendor = steps[index]?.vendor
    const isNamed = (step: PlayedStep): boolean => step.vendor === vendor && step.screen !== null
    const step =
        steps.slice(0, index).findLast((each) => isNamed(each)) ?? steps.slice(index).find((each) => isNamed(each))
    return step?.screen ?? null
}

/** Where a run is to be looked at now; the first step while nothing of it has happened. */
export const placeToWatch = (story: DemoStory, run: StoryRun): SeenAt | undefined => {
    const steps = story.steps.map(({ kind, vendor, screen }, index): PlayedStep => ({
        kind,
        vendor,
        screen,
        outcome: run.steps[index] ?? WAITING,
    }))
    const index = Math.max(
        0,
        steps.findLastIndex((step) => isSeen(step)),
    )
    const step = steps[index]
    if (step === undefined) return undefined
    return { vendor: step.vendor, screen: step.kind === "wait" ? screenOfPause(steps, index) : step.screen }
}

/** The transfer of a run that is being written, or the last one that was made. */
export const transferOf = (run: StoryRun): StoryTransfer | undefined => {
    const index = run.steps.findLastIndex(({ payment, stage }) => payment !== null && stage !== "waiting")
    const step = run.steps[index]
    if (step === undefined || step.payment === null) return undefined
    return {
        id: `${run.id} ${index}`,
        amount: step.payment.amount,
        content: step.payment.content,
        isWriting: step.stage === "running" && run.stage === "playing",
        isDone: step.stage === "done",
    }
}

/** True for a story in which the customer transfers money. */
export const isPaying = (story: DemoStory): boolean =>
    story.steps.some(({ kind, vendor }) => kind === "do" && vendor === "sepay")

/** The stories that reach a vendor: its own first, then those over several. */
export const storiesOf = (stories: ReadonlyArray<DemoStory>, vendor: string): ReadonlyArray<DemoStory> => [
    ...stories.filter((story) => story.vendor === vendor),
    ...stories.filter((story) => story.vendor !== vendor && story.vendors.includes(vendor)),
]
