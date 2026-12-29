import { create, type Mutate, type StoreApi, type UseBoundStore } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { LocalStorage } from "@/modules/storage"

/** Which shop this browser looks at. */
interface ShopScope {
    /** True when the tab's one shop does not exist: nothing of any shop is read. */
    readonly isOnlyUnknown: boolean
    /** The shop picked in the bar, kept in this browser; null until the shops are read. */
    readonly chosen: string | null
    /** The one shop this tab was opened for (`?only=`), or null. */
    readonly only: string | null
    /** False until the address and the tab's storage have been read: nothing of a shop is asked before. */
    readonly isAddressRead: boolean
    /** The bank account whose SePay connection is on screen; null is the first. */
    readonly account: string | null
    /** True when the list of shops could not be read, so the reads go without naming one. */
    readonly isListFailed: boolean
    readonly choose: (id: string | null) => void
    readonly readAddress: (only: string | null) => void
    readonly failList: (isFailed: boolean) => void
    readonly setOnlyUnknown: (isUnknown: boolean) => void
    readonly chooseAccount: (account: string | null) => void
}

/** The shop chosen in the bar stays in this browser; the one-shop mode lasts as long as the tab. */
export const useShopScopeStore: UseBoundStore<Mutate<StoreApi<ShopScope>, [["zustand/persist", unknown]]>> =
    create<ShopScope>()(
        persist(
            (set) => ({
                chosen: null,
                account: null,
                isOnlyUnknown: false,
                only: null,
                isAddressRead: false,
                isListFailed: false,
                choose: (chosen) => set({ chosen, account: null }),
                chooseAccount: (account) => set({ account }),
                readAddress: (only) =>
                    set((scope) =>
                        scope.only === only ? { isAddressRead: true } : { only, account: null, isAddressRead: true },
                    ),
                failList: (isListFailed) => set({ isListFailed }),
                setOnlyUnknown: (isOnlyUnknown) => set({ isOnlyUnknown }),
            }),
            {
                name: "api-sim.shop",
                storage: createJSONStorage(() => LocalStorage),
                partialize: (scope) => ({ chosen: scope.chosen }),
            },
        ),
    )
