"use client"

import { useFormatter, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useIsVendorDown, useVendorTime, useVendorView, useViewerRights } from "@/hooks/sim"
import { VENDORS, type VendorId } from "@/modules/config"
import { VendorControlsBase } from "./component"

/** The vendor whose retries and data are changed. */
type VendorControlsProps = {
    readonly vendor: VendorId
    /** It is the last row of a list of folded parts, so it stands as one of them. */
    readonly isListed?: boolean
}

/** The simulated clock and the data of one vendor. */
export const VendorControls = (props: VendorControlsProps): ReactElement | null => {
    const t = useTranslations("workbench.clock")
    const format = useFormatter()
    const isDown = useIsVendorDown(props.vendor)
    const { view } = useVendorView(props.vendor)
    const time = useVendorTime(props.vendor)
    const { isOperator } = useViewerRights()
    const vendor = VENDORS[props.vendor].name
    const isFast = time.speed === "fast"
    const now = time.now === undefined ? undefined : new Date(time.now)
    const minutes = now && format.dateTime(now, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    const exact = now && format.dateTime(now, { dateStyle: "short", timeStyle: "medium", hourCycle: "h23" })
    // a vendor with no API has nothing to behave or keep time with
    if (isDown || view?.hasApi === false) return null
    return (
        <VendorControlsBase
            props={{
                words: {
                    title: t("title"),
                    summary:
                        minutes === undefined
                            ? t("unread")
                            : t("summary", { time: minutes, speed: t(isFast ? "summaryFast" : "summaryReal") }),
                    speed: t("speed"),
                    time: exact === undefined ? t("unread") : t("time", { time: exact }),
                    timeHint: t(isOperator ? "timeHint" : "timeHintFixed"),
                    forwardHour: t("hour"),
                    forwardDay: t("day"),
                    customHours: t("hours"),
                    hoursError: time.isHoursWrong ? t("hoursError") : "",
                    forward: t("forward"),
                    restore: t("restore"),
                    reset: t("reset", { vendor }),
                    resetTitle: t("resetTitle", { vendor }),
                    resetDescription: t("resetDescription", { vendor }),
                    confirm: t("confirm"),
                    cancel: t("cancel"),
                },
                speed: time.speed,
                speeds: [
                    { id: "real", label: t("real") },
                    { id: "fast", label: t("fast") },
                ],
                hours: time.hours,
                isPending: time.isPending,
                isListed: props.isListed === true,
                canMoveClock: isOperator,
            }}
            on={{
                speed: (value) => time.setSpeed(value === "fast" ? "fast" : "real"),
                hours: time.setHours,
                forwardHour: () => time.forward(1),
                forwardDay: () => time.forward(24),
                forwardTyped: time.forwardTyped,
                restore: time.restore,
                reset: async () => ((await time.reset()) ? "done" : "refused"),
            }}
        />
    )
}
