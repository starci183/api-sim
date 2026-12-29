"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useIsWide } from "@/hooks/reuseables"
import { useIsPhone, useLogCopy, useLogFilters, useLogLines } from "@/hooks/sim"
import { useSlotLabels } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import { SimulationLogBase } from "./component"

/** The vendor whose lines are shown; without one the reader filters all of them, and the address keeps the filters. */
type SimulationLogProps = { readonly vendor?: VendorId }

/** The live log: every call, webhook and control command, each row opening to what was sent and answered. */
export const SimulationLog = (props: SimulationLogProps): ReactElement => {
    const code = useTranslations("app.code")
    const copy = useLogCopy()
    const labelsOf = useSlotLabels()
    const isWide = useIsWide()
    const isPhone = useIsPhone()
    const [isOpen, setIsOpen] = useState<boolean | null>(null)
    const filters = useLogFilters()
    const isOneVendor = props.vendor !== undefined
    const log = useLogLines({
        vendor: props.vendor ?? filters.vendor,
        kind: isOneVendor ? undefined : filters.kind,
        query: isOneVendor ? "" : filters.query,
        isFailedOnly: !isOneVendor && filters.isFailedOnly,
        line: filters.line,
    })
    const isFiltered =
        !isOneVendor &&
        (filters.vendor !== undefined || filters.kind !== undefined || filters.query !== "" || filters.isFailedOnly)
    const lines = "items" in log.slot ? log.slot.items : undefined
    const isBare = log.isSettled && lines?.rows.length === 0 && !isFiltered
    return (
        <SimulationLogBase
            shape={isOneVendor ? "vendor" : "all"}
            props={{
                words: {
                    ...copy.words,
                    caption: lines === undefined || lines.rows.length === 0 ? "" : copy.captionOf(lines.rows.length),
                },
                lines: isBare && !isOneVendor ? { isEmpty: true } : log.slot,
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
                isExpanded: isOpen ?? isWide,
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
                expand: setIsOpen,
                replay: log.replay,
                retry: log.reload,
                loadOlder: log.loadOlder,
            }}
        />
    )
}
