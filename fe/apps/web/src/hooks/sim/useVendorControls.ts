"use client"

import { useState } from "react"
import { mapSlot, slotOfSwr } from "@/hooks/slot"
import { useGetSimVendorViewSwr, usePostSimResetSwr, usePutSimModeSwr, usePutSimRetrySpeedSwr } from "@/hooks/swr"
import type { VendorId } from "@/modules/config"
import type {
    DataSlot,
    SimulationErrorKind,
    SimulationMode,
    SimulationProblem,
    SimulationRetrySpeed,
} from "@/modules/types"
import { isAccepted, toProblem } from "./sim.shared"

/** How long a chosen mode lasts: the next use only, or until it is changed. */
export type ModeScope = "once" | "keep"

/** The state of the mode of one vendor. */
export interface VendorModeState {
    readonly mode: SimulationMode
    readonly scope: ModeScope
    readonly errorKind: SimulationErrorKind
    readonly speed: SimulationRetrySpeed
    /** The uses left of a mode that was set for the next time, or null. */
    readonly remaining: number | null
}

/** The mode, the retry speed and the reset of one vendor. */
export interface VendorControlsRead {
    readonly slot: DataSlot<VendorModeState>
    readonly setMode: (mode: SimulationMode) => void
    readonly setScope: (scope: ModeScope) => void
    readonly setErrorKind: (kind: SimulationErrorKind) => void
    readonly setSpeed: (speed: SimulationRetrySpeed) => void
    readonly reset: () => Promise<boolean>
    readonly reload: () => void
    /** The last choice of the expired mode spoiled the tokens in use and the vendor went back to normal. */
    readonly isSpoiled: boolean
    readonly isPending: boolean
    readonly problem: SimulationProblem | null
}

/** The control bar's state and writes for one vendor. */
export const useVendorControls = (vendor: VendorId): VendorControlsRead => {
    const view = useGetSimVendorViewSwr(vendor)
    const mode = usePutSimModeSwr()
    const speed = usePutSimRetrySpeedSwr()
    const reset = usePostSimResetSwr()
    const [chosenScope, setChosenScope] = useState<ModeScope>("once")
    const [isSpoiled, setIsSpoiled] = useState(false)
    const current = view.data?.mode
    const isSet = current !== undefined && current.mode !== "normal"
    const setScopeOf = (): ModeScope => (current?.remaining === null ? "keep" : "once")
    const scope = isSet ? setScopeOf() : chosenScope
    const after = async (write: Promise<unknown>, expects?: SimulationMode): Promise<boolean> => {
        const done = await isAccepted(write)
        const read = await view.mutate()
        setIsSpoiled(done && expects === "expired" && read?.mode.mode === "normal")
        return done
    }
    const apply = (next: SimulationMode, kind: SimulationErrorKind, use: ModeScope): void => {
        const change = {
            mode: next,
            ...(use === "once" && next !== "normal" ? { times: 1 } : {}),
            ...(next === "error" ? { errorKind: kind } : {}),
        }
        void after(mode.trigger({ vendor, change }), next)
    }
    const kind = current?.errorKind ?? "before"
    return {
        slot: mapSlot(slotOfSwr(view), (read) => ({
            mode: read.mode.mode,
            scope,
            errorKind: read.mode.errorKind,
            speed: read.retrySpeed,
            remaining: read.mode.mode === "normal" ? null : read.mode.remaining,
        })),
        setMode: (next) => apply(next, kind, scope),
        setScope: (next) => {
            setChosenScope(next)
            if (isSet) apply(current.mode, kind, next)
        },
        setErrorKind: (next) => apply("error", next, scope),
        setSpeed: (next) => void after(speed.trigger({ vendor, speed: next })),
        reset: () => after(reset.trigger(vendor)),
        reload: () => void view.mutate(),
        isSpoiled,
        isPending: mode.isMutating || speed.isMutating || reset.isMutating,
        problem: toProblem(mode.error ?? speed.error ?? reset.error),
    }
}
