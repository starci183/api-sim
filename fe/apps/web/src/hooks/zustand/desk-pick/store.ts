import { create, type StoreApi, type UseBoundStore } from "zustand"
import type { VendorId } from "@/modules/config"

/** The job of a row the form was asked to do, with what the row fills it with. */
export interface DeskPick {
    readonly vendor: VendorId
    readonly actionId: string
    readonly values: Readonly<Record<string, string>>
    /** Rises with every press, so the same row can be picked again. */
    readonly seq: number
}

interface DeskPickState {
    readonly picked: DeskPick | null
    readonly pick: (picked: Omit<DeskPick, "seq">) => void
}

/** What a desk asks of the form beside it: the two are drawn apart and share only this. */
export const useDeskPickStore: UseBoundStore<StoreApi<DeskPickState>> = create<DeskPickState>()((set, get) => ({
    picked: null,
    pick: (picked) => set({ picked: { ...picked, seq: (get().picked?.seq ?? 0) + 1 } }),
}))
