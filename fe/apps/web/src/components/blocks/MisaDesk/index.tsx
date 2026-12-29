"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useMisaDesk } from "@/hooks/phone"
import { useIsVendorDown } from "@/hooks/sim"
import { MisaDeskBase } from "./component"

/** The vouchers the app sent to MISA AMIS for the shop on screen. */
export const MisaDesk = (): ReactElement | null => {
    const t = useTranslations("workbench.desk.misa")
    const isDown = useIsVendorDown("misa")
    const desk = useMisaDesk()
    if (isDown) return null
    return (
        <MisaDeskBase
            props={{ title: t("heading"), empty: t("empty"), emptyHint: t("emptyHint"), rows: desk.rows }}
            on={{ settle: desk.settle }}
        />
    )
}
