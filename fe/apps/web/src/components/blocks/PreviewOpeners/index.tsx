"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import { PreviewOpenersBase } from "./component"

/** Whether what stands in the middle is a phone, which can be opened over the whole window. */
type PreviewOpenersProps = {
    readonly hasZoom?: boolean
    readonly hasCast?: boolean
    readonly isDesk?: boolean
    readonly isStaff?: boolean
}

/** Opens the people, or what the app received, over the phone of a preview, or the phone over the whole screen. */
export const PreviewOpeners = (props: PreviewOpenersProps): ReactElement => {
    const t = useTranslations("workbench.stage")
    const open = usePreviewPaneStore((state) => state.open)
    const deskWord = props.isStaff === true ? "openJobs" : "openDesk"
    return (
        <PreviewOpenersBase
            props={{
                cast: t(props.isDesk === true ? deskWord : "openCast"),
                traffic: t("openTraffic"),
                enlarge: t("enlarge"),
                hasZoom: props.hasZoom ?? true,
                hasCast: props.hasCast ?? true,
            }}
            on={{ openCast: () => open("cast"), openTraffic: () => open("traffic"), enlarge: () => open("zoom") }}
        />
    )
}
