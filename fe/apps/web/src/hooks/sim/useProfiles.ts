"use client"

import { useSession } from "@/hooks/auth"
import { slotOfSwr } from "@/hooks/slot"
import { useGetSimProfilesSwr } from "@/hooks/swr"
import type { DataSlot, SimulationProfile } from "@/modules/types"

/** Every profile of the simulator. */
export interface ProfilesRead {
    readonly profiles: ReadonlyArray<SimulationProfile> | undefined
    readonly slot: DataSlot<ReadonlyArray<SimulationProfile>>
    readonly reload: () => void
}

/** Every profile of the simulator, kept up to date for a reader with a session; a guest may not read them. */
export const useProfiles = (): ProfilesRead => {
    const read = useGetSimProfilesSwr(useSession().status === "signed-in")
    return { profiles: read.data, slot: slotOfSwr(read), reload: () => void read.mutate() }
}
