"use client"

import { useFormatter, useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useIsWide } from "@/hooks/reuseables"
import { useSimulationClock, useVendorControls } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import type { SimulationErrorKind, SimulationMode } from "@/modules/types"
import { VendorControlsBase } from "./component"

const MODES: ReadonlyArray<SimulationMode> = ["normal", "duplicate", "slow", "error", "expired"]
const ERROR_KINDS: ReadonlyArray<SimulationErrorKind> = ["before", "after"]

/** The vendor the bar controls. */
type VendorControlsProps = { readonly vendor: VendorId }

/** The control bar of one vendor. */
export const VendorControls = (props: VendorControlsProps): ReactElement => {
    const t = useTranslations("app.controls")
    const modes = useTranslations("app.modes")
    const format = useFormatter()
    const labelsOf = useSlotLabels()
    const controls = useVendorControls(props.vendor)
    const clock = useSimulationClock()
    const isWide = useIsWide()
    const [isOpen, setIsOpen] = useState<boolean | null>(null)
    const now = clock.clock
    const time = now
        ? t("time", { time: format.dateTime(new Date(now.now), { dateStyle: "short", timeStyle: "medium" }) })
        : t("timeUnknown")
    return (
        <VendorControlsBase
            props={{
                words: {
                    title: t("title"),
                    mode: t("mode"),
                    scope: t("scope"),
                    errorKind: t("errorKind"),
                    speed: t("speed"),
                    time,
                    forwardHour: t("forwardHour"),
                    forwardDay: t("forwardDay"),
                    customHours: t("customHours"),
                    forward: t("forward"),
                    restore: t("restore"),
                    reset: t("reset"),
                    resetTitle: t("resetTitle"),
                    resetDescription: t("resetDescription"),
                    cancel: t("cancel"),
                },
                current: mapSlot(controls.slot, (state) => ({
                    mode: state.mode,
                    scope: state.scope,
                    errorKind: state.errorKind,
                    speed: state.speed,
                    remainingText: state.remaining === null ? "" : t("remaining", { count: state.remaining }),
                })),
                labels: labelsOf(t("empty")),
                isExpanded: isOpen ?? isWide,
                modeOptions: MODES.map((value) => ({ value, label: modes(value) })),
                scopeOptions: [
                    { value: "once", label: t("once") },
                    { value: "keep", label: t("keep") },
                ],
                errorKindOptions: ERROR_KINDS.map((value) => ({ value, label: t(`errorKinds.${value}`) })),
                speedOptions: [
                    { value: "real", label: t("speedReal") },
                    { value: "fast", label: t("speedFast") },
                ],
                customHours: clock.hours,
                isPending: controls.isPending,
                problem: controls.problem?.message ?? "",
                notice: controls.isSpoiled ? t("spoiled") : "",
            }}
            on={{
                expand: setIsOpen,
                mode: (value) => {
                    const next = MODES.find((each) => each === value)
                    if (next) controls.setMode(next)
                },
                scope: (value) => controls.setScope(value === "keep" ? "keep" : "once"),
                errorKind: (value) => controls.setErrorKind(value === "after" ? "after" : "before"),
                speed: (value) => controls.setSpeed(value === "fast" ? "fast" : "real"),
                hours: clock.setHours,
                forwardHour: () => clock.forwardHours(1),
                forwardDay: () => clock.forwardHours(24),
                forwardTyped: clock.forwardTyped,
                restore: clock.restore,
                reset: async () => ((await controls.reset()) ? "done" : "refused"),
                retry: controls.reload,
            }}
        />
    )
}
