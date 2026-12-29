import { create, type StoreApi, type UseBoundStore } from "zustand"

/** What can stand over the phone of a preview: the people, the traffic, or the form of everything else. */
type PreviewPane = "cast" | "traffic" | "other"

/** Which part stands over the phone; the first two only where there is no room beside it. */
interface PreviewPaneState {
    readonly pane: PreviewPane | null
    readonly open: (pane: PreviewPane) => void
    readonly close: () => void
}

/** The open part of a preview: the phone, the people and the form are drawn apart and share only this. */
export const usePreviewPaneStore: UseBoundStore<StoreApi<PreviewPaneState>> = create<PreviewPaneState>()((set) => ({
    pane: null,
    open: (pane) => set({ pane }),
    close: () => set({ pane: null }),
}))
