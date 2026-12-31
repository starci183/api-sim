"use client"

import type { ReactNode } from "react"
import { useIsVendorDown } from "@/hooks/sim"
import type { VendorId } from "@/modules/config"

/** The same page while the vendor answers and while it cannot be read. */
type ByVendorReadProps = {
    readonly vendor: VendorId
    readonly read: ReactNode
    readonly unreachable: ReactNode
}

/** Draws the one that fits; until the read fails, that is the vendor's own. */
export const ByVendorRead = (props: ByVendorReadProps): ReactNode =>
    useIsVendorDown(props.vendor) ? props.unreachable : props.read
