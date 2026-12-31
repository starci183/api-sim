"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import { PreviewOpenersBase } from "./component"

/** Opens what the app received and sent over the window of a preview, or that window over the whole screen. */
export const PreviewOpeners = (): ReactElement => {
    const t = useTranslations("workbench.stage")
    const open = usePreviewPaneStore((state) => state.open)
    return (
        <PreviewOpenersBase
            props={{ traffic: t("openTraffic"), enlarge: t("enlarge") }}
            on={{ openTraffic: () => open("traffic"), enlarge: () => open("zoom") }}
        />
    )
}
