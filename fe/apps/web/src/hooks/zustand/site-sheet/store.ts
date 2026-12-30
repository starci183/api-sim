import { create, type StoreApi, type UseBoundStore } from "zustand"

/** The bottom sheets of the phone's bar. */
export type SiteSheet = "vendors" | "more"

/** Which sheet of the phone's bar is open; the bar opens it, the sheet closes itself. */
interface SiteSheetState {
    readonly sheet: SiteSheet | null
    readonly open: (sheet: SiteSheet) => void
    readonly close: () => void
}

/** The open sheet of the phone's bar: the bar and the sheets are drawn apart and share only this. */
export const useSiteSheetStore: UseBoundStore<StoreApi<SiteSheetState>> = create<SiteSheetState>()((set) => ({
    sheet: null,
    open: (sheet) => set({ sheet }),
    close: () => set({ sheet: null }),
}))
