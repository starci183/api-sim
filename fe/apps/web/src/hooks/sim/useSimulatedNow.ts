"use client"

import { useNow } from "next-intl"
import { useGetSimClockSwr } from "@/hooks/swr"

const SECOND = 1000

/**
 * The simulated moment, going on by itself every second: the server is asked once and again only when somebody moves the
 * clock. Nothing until it is read, and nothing is asked where nothing shows it.
 */
export const useSimulatedNow = (isNeeded = true): string | undefined => {
    const clock = useGetSimClockSwr(isNeeded).data
    const realNow = useNow(isNeeded ? { updateInterval: SECOND } : undefined)
    if (clock === undefined) return undefined
    return new Date(Math.max(Date.parse(clock.now), realNow.getTime() + clock.aheadMs)).toISOString()
}
