"use client"

import { useSearchParams } from "next/navigation"
import { API_VENDOR_IDS, type VendorId } from "@/modules/config"
import type { SimulationLogKind } from "@/modules/types"
import { LOG_KINDS, SEARCH_LENGTH } from "@/modules/simulation"

/** What narrows the log and which line is open, as the address holds it. */
export interface LogFilterState {
    readonly kind: SimulationLogKind | undefined
    readonly vendor: VendorId | undefined
    /** The words looked for in the target of a line. */
    readonly query: string
    readonly isFailedOnly: boolean
    /** The sequence number of the open line, or an empty string. */
    readonly line: string
}

/** The filters and the ways to change them. */
export interface LogFilters extends LogFilterState {
    readonly setKind: (kind: string) => void
    readonly setVendor: (vendor: string) => void
    readonly setQuery: (query: string) => void
    readonly setFailedOnly: (isFailedOnly: boolean) => void
    readonly openLine: (line: string) => void
    readonly clear: () => void
}

/**
 * The filters of the log, kept in the query of the address: a reload or a shared link shows the same lines. The history
 * entry is replaced, so typing a word adds no step to go back through.
 */
export const useLogFilters = (): LogFilters => {
    const params = useSearchParams()
    const write = (changes: Readonly<Record<string, string>>): void => {
        const next = new URLSearchParams(params.toString())
        for (const [name, value] of Object.entries(changes)) {
            if (value === "") next.delete(name)
            else next.set(name, value)
        }
        const query = next.toString()
        window.history.replaceState(null, "", query === "" ? window.location.pathname : `?${query}`)
    }
    return {
        kind: LOG_KINDS.find((each) => each === params.get("kind")),
        vendor: API_VENDOR_IDS.find((each) => each === params.get("vendor")),
        query: (params.get("q") ?? "").slice(0, SEARCH_LENGTH),
        isFailedOnly: params.get("failed") === "1",
        line: params.get("line") ?? "",
        setKind: (kind) => write({ kind: LOG_KINDS.find((each) => each === kind) ?? "" }),
        setVendor: (vendor) => write({ vendor: API_VENDOR_IDS.find((each) => each === vendor) ?? "" }),
        setQuery: (query) => write({ q: query.slice(0, SEARCH_LENGTH) }),
        setFailedOnly: (isFailedOnly) => write({ failed: isFailedOnly ? "1" : "" }),
        openLine: (line) => write({ line }),
        clear: () => write({ kind: "", vendor: "", q: "", failed: "" }),
    }
}
