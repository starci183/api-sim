"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useDeskReader, useDeskStage } from "@/hooks/desk"
import { useIsPhone, useIsVendorDown } from "@/hooks/sim"
import { useDeskShapeStore } from "@/hooks/zustand/desk-shape"
import type { VendorId } from "@/modules/config"
import { DeskStageBase } from "./component"
import { DESK_SKINS } from "./skins"

/** How full the played phone's battery is. */
const BATTERY = 82

/** The vendor whose own look stands there. */
type DeskStageProps = {
    readonly vendor: VendorId
    readonly start?: string | undefined
    /** True where the screen follows the played customer. */
    readonly usesPlayed?: boolean | undefined
}

/** A vendor's desk in its own look, when it has one. */
export const DeskStage = (props: DeskStageProps): ReactElement => {
    const t = useTranslations("workbench.desk")
    const skin = DESK_SKINS[props.vendor]
    const reader = props.usesPlayed === true ? "played" : "staff"
    useDeskReader(skin === undefined ? undefined : reader)
    const isPhone = useIsPhone()
    const isMobile = useDeskShapeStore((state) => state.mobile[props.vendor] === true)
    const chosen = isMobile || skin?.frame === "phone" ? "phone" : "window"
    const isDown = useIsVendorDown(props.vendor)
    const stage = useDeskStage(props.vendor, skin, props.start)
    return (
        <DeskStageBase
            props={{
                skin,
                shape: isPhone ? "bare" : chosen,
                isDown,
                screen: stage.screen,
                view: stage.view,
                notice: t("nothing"),
                moveKey: stage.moveKey,
                phone: { label: t("kinds"), clock: stage.now, battery: BATTERY },
            }}
            on={stage.on}
        />
    )
}
