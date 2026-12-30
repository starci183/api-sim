"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useIsPhone, useLogCopy, useLogFilters, useLogLines } from "@/hooks/sim"
import { useSlotLabels } from "@/hooks/slot"
import { SimulationLogBase } from "./component"

/** The live log: every call, webhook and control command, each row opening to what was sent and answered. The address keeps the filters. */
export const SimulationLog = (): ReactElement => {
    const code = useTranslations("app.code")
    const copy = useLogCopy()
    const labelsOf = useSlotLabels()
    const isPhone = useIsPhone()
    const filters = useLogFilters()
    const log = useLogLines({
        vendor: filters.vendor,
        kind: filters.kind,
        query: filters.query,
        isFailedOnly: filters.isFailedOnly,
        line: filters.line,
    })
    const isFiltered =
        filters.vendor !== undefined || filters.kind !== undefined || filters.query !== "" || filters.isFailedOnly
    const lines = "items" in log.slot ? log.slot.items : undefined
    const isBare = log.isSettled && lines?.rows.length === 0 && !isFiltered
    return (
        <SimulationLogBase
            props={{
                words: {
                    ...copy.words,
                    caption: lines === undefined || lines.rows.length === 0 ? "" : copy.captionOf(lines.rows.length),
                },
                lines: isBare ? { isEmpty: true } : log.slot,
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
                },
                isToolbarLoading: lines === undefined && !isFiltered,
                isPhone,
                detail: log.detail,
                isGone: log.isGone,
                hasOlder: log.hasOlder,
                isLoadingOlder: log.isLoadingOlder,
                detailId: filters.line,
                codeLabels: { copy: code("copy"), copied: code("copied"), copyError: code("copyError") },
                isReplaying: log.isReplaying,
            }}
            on={{
                pickKind: filters.setKind,
                pickVendor: filters.setVendor,
                search: filters.setQuery,
                setFailedOnly: filters.setFailedOnly,
                clear: filters.clear,
                open: filters.openLine,
                replay: log.replay,
                retry: log.reload,
                loadOlder: log.loadOlder,
            }}
        />
    )
}
