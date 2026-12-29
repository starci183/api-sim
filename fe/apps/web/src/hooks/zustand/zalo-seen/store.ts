import { create, type Mutate, type StoreApi, type UseBoundStore } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { LocalStorage } from "@/modules/storage"

/** Whether Zalo tells the app that a customer looked at the chat. */
interface ZaloSeenChoice {
    readonly isTold: boolean
    readonly setTold: (isTold: boolean) => void
}

/** The part of the choice the browser keeps. */
interface KeptZaloSeen {
    readonly isTold: boolean
}

/** The choice kept in this browser: told unless somebody tries what happens when a customer has not looked. */
export const useZaloSeenStore: UseBoundStore<Mutate<StoreApi<ZaloSeenChoice>, [["zustand/persist", unknown]]>> =
    create<ZaloSeenChoice>()(
        persist(
            (set) => ({
                isTold: true,
                setTold: (isTold) => set({ isTold }),
            }),
            {
                name: "api-sim.zalo-seen",
                storage: createJSONStorage(() => LocalStorage),
                partialize: (choice): KeptZaloSeen => ({ isTold: choice.isTold }),
            },
        ),
    )
