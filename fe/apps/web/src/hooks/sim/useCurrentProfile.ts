"use client"

import { useSyncExternalStore } from "react"
import { useProfileStore } from "@/hooks/zustand/profile"
import type { SimulationProfile } from "@/modules/types"
import { useProfiles } from "./useProfiles"

const onHydrated = (notify: () => void): (() => void) => useProfileStore.persist.onFinishHydration(notify)

/** Who the reader is now. */
export interface CurrentProfile {
    readonly profile: SimulationProfile | undefined
    /** False until the browser's choice and the profiles are read. */
    readonly isReady: boolean
    readonly choose: (id: string) => void
    readonly signOut: () => void
}

/** The reader's profile; a chosen profile that no longer exists counts as none. */
export const useCurrentProfile = (): CurrentProfile => {
    const profileId = useProfileStore((choice) => choice.profileId)
    const choose = useProfileStore((choice) => choice.choose)
    const signOut = useProfileStore((choice) => choice.signOut)
    const isHydrated = useSyncExternalStore(
        onHydrated,
        () => useProfileStore.persist.hasHydrated(),
        () => false,
    )
    const { profiles } = useProfiles()
    return {
        profile: profiles?.find((each) => each.id === profileId),
        isReady: isHydrated && profiles !== undefined,
        choose,
        signOut,
    }
}
