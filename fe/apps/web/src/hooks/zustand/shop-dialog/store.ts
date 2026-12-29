import { create, type StoreApi, type UseBoundStore } from "zustand"

/** The dialogs of the shop menu; one is open at a time. */
export type ShopDialog = "add" | "rename" | "remove" | "load" | "save"

interface ShopDialogState {
    readonly dialog: ShopDialog | null
    readonly open: (dialog: ShopDialog) => void
    readonly close: () => void
}

/** The open dialog of the shop menu: the bar and the dialogs are drawn apart and share only this. */
export const useShopDialogStore: UseBoundStore<StoreApi<ShopDialogState>> = create<ShopDialogState>()((set) => ({
    dialog: null,
    open: (dialog) => set({ dialog }),
    close: () => set({ dialog: null }),
}))
