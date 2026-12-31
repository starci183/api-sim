"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { mapSlot } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import type { DataSlot, LogJobs, LogJobView, LogOpenJob, SimulationLogKind, VendorCalls } from "@/modules/types"
import { useCallNames } from "./useCallNames"
import { useLogDetail } from "./useLogDetail"
import { useLogWords } from "./useLogWords"
import { useProfiles } from "./useProfiles"
import { useSettled } from "./useSettled"
import { useSimulationLog, type LoggedCall } from "./useSimulationLog"

/** What the reader asks the log for; the server narrows the lines by all of it. */
export interface LogQuery {
    readonly vendor: VendorId | undefined
    readonly kind: SimulationLogKind | undefined
    readonly query: string
    readonly isFailedOnly: boolean
    /** The id of the line the address names, or an empty string. */
    readonly line: string
}

/** The log as jobs in the reader's words. */
export interface LogLinesRead {
    readonly slot: DataSlot<LogJobs>
    /** False while the jobs shown are those of the question before this one. */
    readonly isSettled: boolean
    /** The open job, or null while none is open or it is being read. */
    readonly open: LogOpenJob | null
    /** The newest line of the open job, or an empty string. */
    readonly openId: string
    /** The vendor of the open job, or nothing for a change that concerns all. */
    readonly openVendor: VendorId | undefined
    /** True where the server no longer has the line the address names. */
    readonly isGone: boolean
    readonly hasOlder: boolean
    readonly isLoadingOlder: boolean
    readonly loadOlder: () => void
    readonly reload: () => void
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
}

const NOTHING: ReadonlyArray<LoggedCall> = []

/** The tries of one webhook are one job; any other line is its own. */
const keyOf = ({ entry }: LoggedCall): string => entry.deliveryId ?? entry.id

/** The newest line of each job, the newest job first. */
const newestOf = (calls: ReadonlyArray<LoggedCall>): ReadonlyArray<LoggedCall> => {
    const seen = new Set<string>()
    return calls.filter((call) => {
        const isNew = !seen.has(keyOf(call))
        seen.add(keyOf(call))
        return isNew
    })
}

/**
 * The log as the screen reads it: each job as a row, the failed ones apart, and the job that is open. Until the reader
 * opens one it is the newest that failed, else the newest; it stays the same while new lines come in.
 */
export const useLogLines = (query: LogQuery, calls: VendorCalls): LogLinesRead => {
    const t = useTranslations("app.log")
    const words = useLogWords()
    const detailOf = useLogDetail()
    const { profiles } = useProfiles()
    const asked = useSettled(query.query.trim())
    const log = useSimulationLog({
        vendor: query.vendor,
        kind: query.kind,
        query: asked,
        isFailedOnly: query.isFailedOnly,
        line: query.line,
        isEveryShop: true,
    })
    const nameOf = useCallNames({ calls, views: log.views, profiles })
    const [heldKey, setHeldKey] = useState("")

    const isProblem = ({ entry, delivery }: LoggedCall): boolean =>
        words.isFailure(entry) && delivery?.state !== "delivered"
    const jobs = "items" in log.slot ? newestOf(log.slot.items ?? NOTHING) : NOTHING
    const first = jobs.find((job) => isProblem(job)) ?? jobs[0]
    const standing = jobs.find((job) => keyOf(job) === heldKey) ?? first
    if (standing !== undefined && keyOf(standing) !== heldKey) setHeldKey(keyOf(standing))
    const open = query.line === "" ? standing : log.open
    const openJob = open === undefined ? undefined : jobs.find((job) => keyOf(job) === keyOf(open))

    const aboutOf = (call: LoggedCall): string => {
        const { label, note } = words.resultOf(call.entry, call.delivery)
        if (isProblem(call)) return note === "" ? label : t("about.failed", { result: label, next: note })
        return t(`about.${call.entry.kind}`, { vendor: words.vendorNameOf(call.entry.vendor) })
    }
    const rowOf = (call: LoggedCall): LogJobView => ({
        key: keyOf(call),
        id: call.entry.id,
        time: words.times.short(call.entry.at),
        vendor: words.vendorIdOf(call.entry.vendor),
        title: nameOf(call),
        about: aboutOf(call),
    })
    return {
        slot: mapSlot(log.slot, () => ({
            problems: jobs.filter((job) => isProblem(job)).map((job) => rowOf(job)),
            rest: jobs.filter((job) => !isProblem(job)).map((job) => rowOf(job)),
        })),
        isSettled: log.isSettled,
        open:
            open === undefined
                ? null
                : {
                      ...detailOf(open),
                      title: nameOf(open),
                      about: t("about.job", { vendor: words.vendorNameOf(open.entry.vendor), job: nameOf(open) }),
                  },
        openId: openJob?.entry.id ?? "",
        openVendor: open === undefined ? undefined : words.vendorIdOf(open.entry.vendor),
        isGone: log.isGone,
        hasOlder: log.hasOlder,
        isLoadingOlder: log.isLoadingOlder,
        loadOlder: log.loadOlder,
        reload: log.reload,
        replay: log.replay,
        isReplaying: log.isReplaying,
    }
}
