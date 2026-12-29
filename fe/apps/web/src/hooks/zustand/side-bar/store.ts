import { create, type Mutate, type StoreApi, type UseBoundStore } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { LocalStorage } from "@/modules/storage"

/** Whether the side bar is folded to its icons. */
interface SideBarChoice {
    readonly isFolded: boolean
    readonly setFolded: (isFolded: boolean) => void
}

/** The part of the choice the browser keeps. */
interface KeptFold {
    readonly isFolded: boolean
}

/** The width the reader left the side bar at, kept in this browser; open until they fold it. */
export const useSideBarStore: UseBoundStore<Mutate<StoreApi<SideBarChoice>, [["zustand/persist", unknown]]>> =
    create<SideBarChoice>()(
        persist(
            (set) => ({
                isFolded: false,
                setFolded: (isFolded) => set({ isFolded }),
            }),
            {
                name: "api-sim.side-bar",
                storage: createJSONStorage(() => LocalStorage),
                partialize: (choice): KeptFold => ({ isFolded: choice.isFolded }),
            },
        ),
    )
