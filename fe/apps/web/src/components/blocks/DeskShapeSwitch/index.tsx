"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useIsPhone } from "@/hooks/sim"
import { useDeskShapeStore } from "@/hooks/zustand/desk-shape"
import type { VendorId } from "@/modules/config"
import { DeskShapeSwitchBase } from "./component"

/** The vendor whose window it turns. */
type DeskShapeSwitchProps = { readonly vendor: VendorId }

/** "Desktop or phone" over a window; a real phone has no choice to make. */
export const DeskShapeSwitch = (props: DeskShapeSwitchProps): ReactElement | null => {
    const t = useTranslations("workbench.stage")
    const isPhone = useIsPhone()
    const isMobile = useDeskShapeStore((state) => state.mobile[props.vendor] === true)
    const turn = useDeskShapeStore((state) => state.turn)
    if (isPhone) return null
    return (
        <DeskShapeSwitchBase
            props={{
                label: t("shape"),
                items: [
                    { id: "window", label: t("desktop") },
                    { id: "phone", label: t("phone") },
                ],
                selected: isMobile ? "phone" : "window",
            }}
            on={{ choose: (id) => turn(props.vendor, id === "phone") }}
        />
    )
}
