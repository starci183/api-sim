"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useDesk } from "@/hooks/desk"
import { useIsVendorDown } from "@/hooks/sim"
import { useSlotLabels } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import { VendorDeskBase } from "./component"

/** The vendor whose desk it is. */
type VendorDeskProps = { readonly vendor: VendorId }

/** The desk of a vendor without a phone, at the chosen shop. */
export const VendorDesk = (props: VendorDeskProps): ReactElement | null => {
    const t = useTranslations("workbench.desk")
    const labelsOf = useSlotLabels()
    const isDown = useIsVendorDown(props.vendor)
    const desk = useDesk(props.vendor)
    const [kindId, setKindId] = useState("")
    const [rowId, setRowId] = useState<string | undefined>(undefined)
    if (isDown) return null
    return (
        <VendorDeskBase
            props={{
                vendor: props.vendor,
                tabsLabel: t("kinds"),
                desk: desk.slot,
                labels: labelsOf(t("nothing")),
                kindId,
                rowId,
                newRowIds: desk.newRowIds,
                isPending: desk.isPending,
                failed: desk.failed,
            }}
            on={{
                openKind: (id) => {
                    setKindId(id)
                    setRowId(undefined)
                },
                openRow: setRowId,
                press: (rowId, job) => void desk.press(rowId, job),
                retry: desk.reload,
            }}
        />
    )
}
