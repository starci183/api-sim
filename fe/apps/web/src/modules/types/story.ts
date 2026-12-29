import type { VendorId } from "@/modules/config"

/** A text the server holds in the two languages of the screens. */
export interface StoryText {
    readonly vi: string
    readonly en: string
}

/** One step of a demo story: a person does something, time passes, or the app is waited for. */
export interface DemoStoryStep {
    readonly kind: "do" | "wait" | "expect"
    /** The vendor it happens at. */
    readonly vendor: string
    /** The screen of the vendor it is seen on; null where the vendor has one, or none. */
    readonly screen: string | null
    /** Null for a pause nobody has to know of. */
    readonly title: StoryText | null
}

/** One demo story: a real situation at a vendor, or over several. */
export interface DemoStory {
    readonly id: string
    /** A vendor id, or `across`. */
    readonly vendor: string
    /** Every vendor it reaches, in its order. */
    readonly vendors: ReadonlyArray<string>
    readonly title: StoryText
    readonly steps: ReadonlyArray<DemoStoryStep>
}

/** How a step stands. `missed`: the app did not do it in time; `unconnected`: no app is there to do it. */
export type StoryStage = "waiting" | "running" | "done" | "missed" | "unconnected"

/** What stands behind a step that was missed, or that the simulator showed a sample of. */
export type StoryReason = "no-answer" | "app-error" | "no-failure" | "not-sent" | "nothing-there" | "refused" | "sample"

/** What came of one step. */
export interface StoryOutcome {
    readonly stage: StoryStage
    readonly durationMs: number | null
    /** The status the app answered a webhook with; null when there is none to tell. */
    readonly status: number | null
    readonly reason: StoryReason | null
}

/** How fast the pauses pass. */
export type StorySpeed = 1 | 3

/** One playing of a story at a shop. */
export interface StoryRun {
    readonly id: string
    readonly scenario: string
    readonly shop: string
    /** The person who plays the customer. */
    readonly profile: string
    readonly stage: "playing" | "finished" | "stopped" | "failed"
    /** One for each step of the story, in its order. */
    readonly steps: ReadonlyArray<StoryOutcome>
}

/** One story as a line of a list. */
export interface StoryRow {
    readonly id: string
    readonly title: string
    readonly length: string
    /** What the button that plays it is called. */
    readonly play: string
}

/** The stories under one name: those of a vendor, or those over several. */
export interface StoryGroup {
    readonly id: string
    readonly title: string
    /** Whose logo stands at each line; null where none does. */
    readonly vendor: VendorId | null
    readonly rows: ReadonlyArray<StoryRow>
}

/** One step as a reader follows it. */
export interface StoryStepView {
    readonly id: string
    readonly label: string
    readonly state: "complete" | "running" | "upcoming" | "error" | "paused"
    /** Why the app did not do it, or an empty string. */
    readonly note: string
    /** How long the app took, or an empty string. */
    readonly took: string
}

/** The way to a phone a story moves. */
interface StoryPhone {
    readonly label: string
    readonly href: string
}

/** One playing of a story as it stands on the screen. */
export interface StoryRunView {
    readonly title: string
    readonly customer: string
    /** How it ended; an empty string while it plays. */
    readonly ending: string
    readonly isPlaying: boolean
    readonly steps: ReadonlyArray<StoryStepView>
    /** The step that is being played, or the last one. */
    readonly currentId: string
    /** The screen to look at now, at the vendor of the page; an empty string where the story shows nothing there. */
    readonly screen: string
    /** Null where the phone stands beside it, or where no vendor of the story has one. */
    readonly phone: StoryPhone | null
}
