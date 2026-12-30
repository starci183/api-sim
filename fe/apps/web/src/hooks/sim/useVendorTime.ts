"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { useGetSimClockSwr, usePostSimClockSwr, usePostSimResetSwr, usePutSimRetrySpeedSwr } from "@/hooks/swr"
import { VENDORS, type VendorId } from "@/modules/config"
import type { SimulationClockMove, SimulationRetrySpeed } from "@/modules/types"
import { useSimulatedNow } from "./useSimulatedNow"
import { useSimulationWrite } from "./useSimulationWrite"
import { useVendorView } from "./useVendorView"

const HOUR = 3_600_000

/** The simulated clock, the retry speed and the data of one vendor, each change saying when it did not work. */
export interface VendorTimeRead {
    /** The simulated moment, or nothing until it is read. */
    readonly now: string | undefined
    readonly speed: SimulationRetrySpeed
    readonly setSpeed: (speed: SimulationRetrySpeed) => void
    /** The hours typed in the field, and whether they are no number above zero. */
    readonly hours: string
    readonly isHoursWrong: boolean
    readonly setHours: (hours: string) => void
    readonly forward: (hours: number) => void
    readonly forwardTyped: () => void
    readonly restore: () => void
    readonly reset: () => Promise<boolean>
    readonly isPending: boolean
}

/** Moves the simulated time, sets how fast one vendor retries, and puts its data back to the start. */
export const useVendorTime = (vendor: VendorId): VendorTimeRead => {
    const t = useTranslations("workbench.clock")
    const { view, reload } = useVendorView(vendor)
    const clock = useGetSimClockSwr()
    const now = useSimulatedNow()
    const postClock = usePostSimClockSwr()
    const putSpeed = usePutSimRetrySpeedSwr()
    const postReset = usePostSimResetSwr()
    const write = useSimulationWrite()
    const [hours, setHours] = useState("2")
    const typed = Number(hours.trim().replace(",", "."))
    const isHoursWrong = !(typed > 0 && Number.isFinite(typed))
    const name = VENDORS[vendor].name

    const move = async (change: SimulationClockMove): Promise<void> => {
        await write({ vendor, run: () => postClock.trigger(change), failed: t("failedClock") })
        await clock.mutate()
        reload()
    }
    const forward = (count: number): void => void move({ forwardMs: Math.round(count * HOUR) })
    const changeSpeed = async (speed: SimulationRetrySpeed): Promise<void> => {
        await write({ vendor, run: () => putSpeed.trigger({ vendor, speed }), failed: t("failedSpeed") })
        reload()
    }
    return {
        now,
        speed: view?.retrySpeed ?? "real",
        setSpeed: (speed) => void changeSpeed(speed),
        hours,
        isHoursWrong,
        setHours,
        forward,
        forwardTyped: () => (isHoursWrong ? undefined : forward(typed)),
        restore: () => void move({ reset: true }),
        reset: async () => {
            const done = await write({
                vendor,
                run: () => postReset.trigger(vendor).then(() => true),
                failed: t("failedReset", { vendor: name }),
                done: t("done", { vendor: name }),
            })
            reload()
            return done === true
        },
        isPending: postClock.isMutating || putSpeed.isMutating || postReset.isMutating,
    }
}
