import { create, type StoreApi, type UseBoundStore } from "zustand"
import type { StorySpeed } from "@/modules/types"

/** The run that stays on screen after its end, and how fast the next one plays. */
interface DemoStoryState {
    /** The id of the run on screen; an empty string while the list stands there. */
    readonly runId: string
    readonly speed: StorySpeed
    /** The last place the page was turned to for a story. */
    readonly followed: string
    /** The phone was over the whole window when the page was turned, and is to be so again. */
    readonly isGrownBack: boolean
    readonly keep: (runId: string) => void
    readonly leave: () => void
    readonly setSpeed: (speed: StorySpeed) => void
    readonly follow: (place: string, isGrown: boolean) => void
    readonly grownBack: () => void
}

/** What the places that show the demo stories share: the page, the drawer, the side of the enlarged phone. */
export const useDemoStoryStore: UseBoundStore<StoreApi<DemoStoryState>> = create<DemoStoryState>()((set) => ({
    runId: "",
    speed: 1,
    followed: "",
    isGrownBack: false,
    keep: (runId) => set({ runId }),
    leave: () => set({ runId: "" }),
    setSpeed: (speed) => set({ speed }),
    follow: (place, isGrown) => set({ followed: place, isGrownBack: isGrown }),
    grownBack: () => set({ isGrownBack: false }),
}))
