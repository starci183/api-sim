import { create, type StoreApi, type UseBoundStore } from "zustand"

interface DeskReaderState {
    /** How many frames on screen are read by the shop's staff, and how many by a played customer. */
    readonly staff: number
    readonly played: number
    readonly enter: (who: "staff" | "played") => void
    readonly leave: (who: "staff" | "played") => void
}

/** Who reads the desks on screen, so that what names a played customer can stand only where there is one. */
export const useDeskReaderStore: UseBoundStore<StoreApi<DeskReaderState>> = create<DeskReaderState>()((set) => ({
    staff: 0,
    played: 0,
    enter: (who) => set((was) => ({ [who]: was[who] + 1 })),
    leave: (who) => set((was) => ({ [who]: was[who] - 1 })),
}))
