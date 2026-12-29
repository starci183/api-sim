import { create, type StoreApi, type UseBoundStore } from "zustand"

/** Whether the owner of the Page is played, and not one of the customers. */
interface PageOwnerState {
    readonly isPage: boolean
    readonly play: (isPage: boolean) => void
}

/** Who stands before the Facebook Page: the list of people, the phone and its drawer share only this. A reload plays a customer again. */
export const usePageOwnerStore: UseBoundStore<StoreApi<PageOwnerState>> = create<PageOwnerState>()((set) => ({
    isPage: false,
    play: (isPage) => set({ isPage }),
}))
