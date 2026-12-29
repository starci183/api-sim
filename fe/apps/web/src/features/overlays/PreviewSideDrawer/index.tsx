"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import type { PreviewFilling, VendorCalls } from "@/modules/types"
import { PreviewSideDrawerBase } from "./component"

/** Which part it holds, and what the vendor fills it with. */
type PreviewSideDrawerProps = {
    readonly side: "cast" | "traffic"
    readonly filling: PreviewFilling
    readonly calls: VendorCalls
}

/** One part of a preview over its phone, on a screen without room beside it. */
export const PreviewSideDrawer = (props: PreviewSideDrawerProps): ReactElement => {
    const t = useTranslations("workbench.stage")
    const isOpen = usePreviewPaneStore((state) => state.pane === props.side)
    const close = usePreviewPaneStore((state) => state.close)
    return (
        <PreviewSideDrawerBase
            props={{
                side: props.side,
                filling: props.filling,
                calls: props.calls,
                isOpen,
                title: props.side === "cast" ? t("openCast") : t("openTraffic"),
                closeLabel: t("close"),
            }}
            on={{ close }}
        />
    )
}
