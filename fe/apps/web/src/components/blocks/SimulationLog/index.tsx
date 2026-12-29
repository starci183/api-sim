"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useIsWide } from "@/hooks/reuseables"
import { useLogLines } from "@/hooks/sim"
import { useSlotLabels } from "@/hooks/slot"
import { VENDOR_IDS, VENDOR_NAMES, type VendorId } from "@/modules/config"
import type { SimulationLogKind } from "@/modules/types"
import { SimulationLogBase } from "./component"

const KINDS: ReadonlyArray<SimulationLogKind> = ["api", "webhook", "control"]
const ALL = "all"
const VENDOR_OPTIONS = VENDOR_IDS.map((id) => ({ id, label: VENDOR_NAMES[id] }))

/** The vendor whose lines are shown; without one the reader filters all of them. */
type SimulationLogProps = { readonly vendor?: VendorId }

/** The live log: every call, webhook and control command, each row opening to what was sent and answered. */
export const SimulationLog = (props: SimulationLogProps): ReactElement => {
    const t = useTranslations("app.log")
    const code = useTranslations("app.code")
    const labelsOf = useSlotLabels()
    const isWide = useIsWide()
    const [picked, setPicked] = useState<Readonly<Record<string, string>>>({ vendor: ALL, kind: ALL })
    const [isOpen, setIsOpen] = useState<boolean | null>(null)
    const log = useLogLines(
        props.vendor ?? VENDOR_IDS.find((each) => each === picked.vendor),
        KINDS.find((each) => each === picked.kind),
    )
    const filters = [
        {
            id: "vendor",
            label: t("filterVendor"),
            value: picked.vendor ?? ALL,
            options: [{ id: ALL, label: t("allVendors") }, ...VENDOR_OPTIONS],
        },
        {
            id: "kind",
            label: t("filterKind"),
            value: picked.kind ?? ALL,
            options: [{ id: ALL, label: t("allKinds") }, ...KINDS.map((id) => ({ id, label: t(`kinds.${id}`) }))],
        },
    ]
    return (
        <SimulationLogBase
            props={{
                title: t("title"),
                replay: t("replay"),
                lines: log.slot,
                labels: labelsOf(t("empty")),
                filters: props.vendor === undefined ? filters : [],
                isFoldable: props.vendor !== undefined,
                isExpanded: isOpen ?? isWide,
                codeLabels: { copy: code("copy"), copied: code("copied"), copyError: code("copyError") },
                isReplaying: log.isReplaying,
            }}
            on={{
                pick: (id, value) => setPicked({ ...picked, [id]: value }),
                expand: setIsOpen,
                replay: log.replay,
                retry: log.reload,
            }}
        />
    )
}
