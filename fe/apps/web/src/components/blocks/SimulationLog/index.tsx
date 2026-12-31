"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useIsPhone, useLogCopy, useLogFilters, useLogLines } from "@/hooks/sim"
import { useSlotLabels } from "@/hooks/slot"
import { useCodeColours } from "@/hooks/reuseables"
import type { VendorCalls } from "@/modules/types"
import { SimulationLogBase } from "./component"

type SimulationLogProps = {
    /** What the calls of the app are named, at every vendor. */
    readonly calls: VendorCalls
}

/** The live log: every call, webhook and act as a job, beside the one that is open. The address keeps the filters and the open job. */
export const SimulationLog = (props: SimulationLogProps): ReactElement => {
    const code = useTranslations("app.code")
    const copy = useLogCopy()
    const labelsOf = useSlotLabels()
    const filters = useLogFilters()
    const isPhone = useIsPhone()
    const [part, setPart] = useState("request")
    const log = useLogLines(
        {
            vendor: filters.vendor,
            kind: filters.kind,
            query: filters.query,
            isFailedOnly: filters.isFailedOnly,
            line: filters.line,
        },
        props.calls,
    )
    const colours = useCodeColours(log.open?.parts.flatMap(({ blocks }) => blocks) ?? [])
    const hiddenCount = [filters.kind !== undefined, filters.vendor !== undefined, filters.isFailedOnly].filter(
        Boolean,
    ).length
    const isFiltered = hiddenCount > 0 || filters.query !== ""
    const jobs = "items" in log.slot ? log.slot.items : undefined
    const isBare = log.isSettled && jobs !== undefined && jobs.problems.length + jobs.rest.length === 0 && !isFiltered
    return (
        <SimulationLogBase
            props={{
                words: copy.words,
                jobs: isBare ? { isEmpty: true } : log.slot,
                labels: { ...labelsOf(copy.words.emptyTitle), error: copy.errorTitle },
                filters: {
                    kind: filters.kind ?? copy.all,
                    kinds: copy.kinds,
                    vendor: filters.vendor ?? copy.all,
                    vendors: copy.vendors,
                    vendorMark: filters.vendor,
                    query: filters.query,
                    isFailedOnly: filters.isFailedOnly,
                    isFiltered,
                    hiddenCount,
                    hiddenLabel: copy.hiddenOf(hiddenCount),
                },
                open: log.open,
                // a phone shows the list alone until a job is chosen: no row of it is open
                openId: isPhone && filters.line === "" ? "" : log.openId,
                openVendor: log.openVendor,
                isChosen: filters.line !== "",
                part,
                isGone: log.isGone,
                isPhone,
                hasOlder: log.hasOlder,
                isLoadingOlder: log.isLoadingOlder,
                codeLabels: { copy: code("copy"), copied: code("copied"), copyError: code("copyError") },
                isReplaying: log.isReplaying,
                colours,
            }}
            on={{
                pickKind: filters.setKind,
                pickVendor: filters.setVendor,
                search: filters.setQuery,
                setFailedOnly: filters.setFailedOnly,
                clear: filters.clear,
                open: filters.openLine,
                pickPart: setPart,
                replay: log.replay,
                retry: log.reload,
                loadOlder: log.loadOlder,
            }}
        />
    )
}
