import { create, type Mutate, type StoreApi, type UseBoundStore } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { LocalStorage } from "@/modules/storage"

/** Who the reader of this browser is: a profile's id, never a password. */
interface ProfileChoice {
    readonly profileId: string | null
    readonly choose: (id: string) => void
    readonly signOut: () => void
}

/** The part of the choice the browser keeps. */
interface KeptChoice {
    readonly profileId: string | null
}

/** The chosen profile, kept in this browser. */
export const useProfileStore: UseBoundStore<Mutate<StoreApi<ProfileChoice>, [["zustand/persist", unknown]]>> =
    create<ProfileChoice>()(
        persist(
            (set) => ({
                profileId: null,
                choose: (id) => set({ profileId: id }),
                signOut: () => set({ profileId: null }),
            }),
            {
                name: "api-sim.profile",
                storage: createJSONStorage(() => LocalStorage),
                partialize: (choice): KeptChoice => ({ profileId: choice.profileId }),
            },
        ),
    )
