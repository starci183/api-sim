import { create, type StoreApi, type UseBoundStore } from "zustand"
import { paneAfterJob } from "@/modules/desk"
import type { PreviewPane } from "@/modules/types"

/** Which part stands over the middle; the traffic only where there is no room beside it. */
interface PreviewPaneState {
    readonly pane: PreviewPane | null
    readonly open: (pane: PreviewPane) => void
    readonly close: () => void
    /** A job was pressed whose outcome is in the phone: a part that covers the phone makes way. */
    readonly uncover: () => void
}

/** The open part of a preview: the openers, the drawers and the phone are drawn apart and share only this. */
export const usePreviewPaneStore: UseBoundStore<StoreApi<PreviewPaneState>> = create<PreviewPaneState>()((set) => ({
    pane: null,
    open: (pane) => set({ pane }),
    close: () => set({ pane: null }),
    uncover: () => set((was) => ({ pane: paneAfterJob(was.pane) })),
}))
