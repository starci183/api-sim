"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import { PreviewOpenersBase } from "./component"

/** Opens the people, or what the app received, over the phone of a preview, or the phone over the whole screen. */
export const PreviewOpeners = (): ReactElement => {
    const t = useTranslations("workbench.stage")
    const open = usePreviewPaneStore((state) => state.open)
    return (
        <PreviewOpenersBase
            props={{ cast: t("openCast"), traffic: t("openTraffic"), enlarge: t("enlarge") }}
            on={{ openCast: () => open("cast"), openTraffic: () => open("traffic"), enlarge: () => open("zoom") }}
        />
    )
}
