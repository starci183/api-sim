"use client"

import { useState } from "react"
import { useGetSimClockSwr, usePostSimClockSwr } from "@/hooks/swr"
import type { SimulationClock, SimulationClockMove } from "@/modules/types"
import { isAccepted } from "./sim.shared"

const HOUR = 3_600_000

/** The simulated time and the ways to move it. */
export interface SimulationClockControl {
    readonly clock: SimulationClock | undefined
    /** The hours typed in the custom field. */
    readonly hours: string
    readonly setHours: (hours: string) => void
    readonly forwardHours: (hours: number) => void
    readonly forwardTyped: () => void
    readonly restore: () => void
}

/** The simulated clock. */
export const useSimulationClock = (): SimulationClockControl => {
    const read = useGetSimClockSwr()
    const post = usePostSimClockSwr()
    const [hours, setHours] = useState("2")
    const move = async (change: SimulationClockMove): Promise<void> => {
        await isAccepted(post.trigger(change))
        await read.mutate()
    }
    const forwardHours = (count: number): void => {
        if (count > 0) void move({ forwardMs: Math.round(count * HOUR) })
    }
    return {
        clock: read.data,
        hours,
        setHours,
        forwardHours,
        forwardTyped: () => forwardHours(Number(hours.replace(",", "."))),
        restore: () => void move({ reset: true }),
    }
}
