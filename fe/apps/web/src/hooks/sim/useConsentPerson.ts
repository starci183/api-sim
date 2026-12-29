"use client"

import { useState } from "react"
import type { DataSlot, SimulationProfile } from "@/modules/types"
import { useCurrentProfile } from "./useCurrentProfile"
import { useProfiles } from "./useProfiles"

/** Who answers a permission page, and the choosing of somebody else. */
export interface ConsentPerson {
    readonly person: SimulationProfile | undefined
    readonly people: DataSlot<ReadonlyArray<SimulationProfile>>
    /** False until the profiles and the browser's own choice are read. */
    readonly isReady: boolean
    /** True when the profiles could not be read and none were read before. */
    readonly isFailed: boolean
    /** The list of people stands in place of the request. */
    readonly isPicking: boolean
    readonly startPicking: () => void
    readonly pick: (id: string) => void
    readonly reload: () => void
}

/**
 * The person of a permission page: the one picked here, else the one the app suggests by email, else the one played in
 * this browser. Picking also makes that person the one played.
 */
export const useConsentPerson = (loginHint: string): ConsentPerson => {
    const { profiles, slot, reload } = useProfiles()
    const current = useCurrentProfile()
    const [pickedId, setPickedId] = useState<string | undefined>(undefined)
    const [isAsking, setIsAsking] = useState(false)
    const find = (match: (each: SimulationProfile) => boolean): SimulationProfile | undefined =>
        profiles?.find((each) => match(each))
    const person =
        find((each) => each.id === pickedId) ??
        (loginHint === "" ? undefined : find((each) => each.email === loginHint)) ??
        current.profile
    return {
        person,
        people: slot,
        isReady: current.isReady,
        isFailed: slot.isError === true,
        isPicking: isAsking || (current.isReady && person === undefined),
        startPicking: () => setIsAsking(true),
        pick: (id) => {
            setPickedId(id)
            setIsAsking(false)
            current.choose(id)
        },
        reload,
    }
}
