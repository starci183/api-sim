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

/** The word over each side; beside a desk the people stand with the jobs. */
const TITLES = { cast: "openCast", desk: "openDesk", traffic: "openTraffic" } as const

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
                title: t(TITLES[props.side === "cast" && props.filling.desk !== undefined ? "desk" : props.side]),
                closeLabel: t("close"),
            }}
            on={{ close }}
        />
    )
}
