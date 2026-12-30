import { create, type StoreApi, type UseBoundStore } from "zustand"
import type { VendorId } from "@/modules/config"

interface DeskShapeState {
    /** The vendors whose window the reader turned into a phone; every other one stands as a window. */
    readonly mobile: Readonly<Partial<Record<VendorId, boolean>>>
    readonly turn: (vendor: VendorId, isMobile: boolean) => void
}

/** "Desktop or phone", kept for each vendor while the page is open. */
export const useDeskShapeStore: UseBoundStore<StoreApi<DeskShapeState>> = create<DeskShapeState>()((set) => ({
    mobile: {},
    turn: (vendor, isMobile) => set((was) => ({ mobile: { ...was.mobile, [vendor]: isMobile } })),
}))
