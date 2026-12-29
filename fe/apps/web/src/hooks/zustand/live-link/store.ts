import { create, type StoreApi, type UseBoundStore } from "zustand"

/** Where the stream of changes stands. */
interface LiveLinkState {
    /** The stream broke and is not back: what is on screen may be old. */
    readonly isLost: boolean
    /** True while every change comes in by itself: the reads have caught up and the stream has not broken since. */
    readonly isLive: boolean
    /** Which time in a row the reads have caught up with the stream; 0 before the first. */
    readonly round: number
    /** Which opening of the stream this is; a break and a rest count too, so an older one is told apart. */
    readonly opening: number
    readonly lose: () => void
    /** The stream was let go on purpose, by a tab nobody looks at. */
    readonly rest: () => void
    /** The stream stands again and the reads are on their way; answers which opening it is. */
    readonly open: () => number
    /** Every read has been read again since that opening; it says nothing when the stream has broken meanwhile. */
    readonly catchUp: (opening: number) => void
}

/** The state of the stream of changes, written by its one subscription. */
export const useLiveLinkStore: UseBoundStore<StoreApi<LiveLinkState>> = create<LiveLinkState>()((set, get) => ({
    isLost: false,
    isLive: false,
    round: 0,
    opening: 0,
    lose: () => set((link) => ({ isLost: true, isLive: false, opening: link.opening + 1 })),
    rest: () => set((link) => ({ isLost: false, isLive: false, opening: link.opening + 1 })),
    open: () => {
        set((link) => ({ isLost: false, opening: link.opening + 1 }))
        return get().opening
    },
    catchUp: (opening) => set((link) => (link.opening === opening ? { isLive: true, round: link.round + 1 } : link)),
}))
