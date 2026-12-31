"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import type { PreviewFilling, VendorCalls } from "@/modules/types"
import { PreviewSideDrawerBase } from "./component"

/** What the vendor fills it with. */
type PreviewSideDrawerProps = {
    readonly filling: PreviewFilling
    readonly calls: VendorCalls
}

/** What stands at the right of a window, over it on a screen without room beside it. */
export const PreviewSideDrawer = (props: PreviewSideDrawerProps): ReactElement => {
    const t = useTranslations("workbench.stage")
    const isOpen = usePreviewPaneStore((state) => state.pane === "traffic")
    const close = usePreviewPaneStore((state) => state.close)
    return (
        <PreviewSideDrawerBase
            props={{
                filling: props.filling,
                calls: props.calls,
                isOpen,
                title: t("openTraffic"),
                closeLabel: t("close"),
            }}
            on={{ close }}
        />
    )
}
