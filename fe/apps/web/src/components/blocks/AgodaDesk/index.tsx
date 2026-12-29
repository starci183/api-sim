"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useAgodaDesk } from "@/hooks/phone"
import { useIsVendorDown } from "@/hooks/sim"
import { AgodaDeskBase } from "./component"

/** The bookings of the shop on screen at Agoda. */
export const AgodaDesk = (): ReactElement | null => {
    const t = useTranslations("workbench.desk.agoda")
    const isDown = useIsVendorDown("agoda")
    const desk = useAgodaDesk()
    if (isDown) return null
    return (
        <AgodaDeskBase
            props={{ title: t("heading"), empty: t("empty"), emptyHint: t("emptyHint"), rows: desk.rows }}
            on={{ settle: desk.settle }}
        />
    )
}
