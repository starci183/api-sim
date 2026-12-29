"use client"

import { useFormatter, useTranslations } from "next-intl"
import { VENDOR_IDS, VENDOR_NAMES, type VendorId } from "@/modules/config"
import type { LogResult, SimulationDelivery, SimulationLogEntry } from "@/modules/types"

/** The times of the log, to the second in a row and to the minute in a sentence. */
export interface LogTimes {
    readonly exact: (at: string) => string
    readonly short: (at: string) => string
    readonly day: (at: string) => string
}

/** The words a line of the log is read with, shared by the table and the open line. */
export interface LogWords {
    readonly times: LogTimes
    readonly vendorIdOf: (vendor: string) => VendorId | undefined
    readonly vendorNameOf: (vendor: string) => string
    readonly isFailure: (entry: SimulationLogEntry) => boolean
    readonly resultOf: (entry: SimulationLogEntry, delivery: SimulationDelivery | undefined) => LogResult
}

/** The vendor's id, or nothing for a name the app does not know, such as a change that concerns all. */
const vendorIdOf = (vendor: string): VendorId | undefined => VENDOR_IDS.find((id) => id === vendor)

const isFailure = (entry: SimulationLogEntry): boolean =>
    entry.failure !== null || entry.status === null || entry.status >= 400

/** How one line of the log ended, in the reader's words. */
export const useLogWords = (): LogWords => {
    const t = useTranslations("app.log")
    const format = useFormatter()
    const times: LogTimes = {
        exact: (at) =>
            format.dateTime(new Date(at), {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hourCycle: "h23",
            }),
        short: (at) => format.dateTime(new Date(at), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
        day: (at) => format.dateTime(new Date(at), { weekday: "long", day: "numeric", month: "numeric" }),
    }
    const labelOf = (entry: SimulationLogEntry): string => {
        const status = String(entry.status ?? "")
        if (entry.failure !== null && entry.failure !== "status") return t(`result.${entry.failure}`)
        if (entry.status === null) return t("result.none")
        if (!isFailure(entry)) return status
        return t(entry.kind === "webhook" ? "result.status" : "result.apiStatus", { status })
    }
    const noteOf = (entry: SimulationLogEntry, delivery: SimulationDelivery | undefined): string => {
        if (!isFailure(entry) || delivery === undefined) return ""
        if (delivery.nextAttemptAt !== null) return t("next", { time: times.short(delivery.nextAttemptAt) })
        return delivery.state === "failed" ? t("spent") : ""
    }
    return {
        times,
        vendorIdOf,
        vendorNameOf: (vendor) => {
            const id = vendorIdOf(vendor)
            if (id !== undefined) return VENDOR_NAMES[id]
            return vendor === "" ? t("everyVendor") : vendor
        },
        isFailure,
        resultOf: (entry, delivery) => ({
            isFailure: isFailure(entry),
            label: labelOf(entry),
            note: noteOf(entry, delivery),
        }),
    }
}
