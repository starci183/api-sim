"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import { useZaloSeenStore } from "@/hooks/zustand/zalo-seen"
import { VENDORS, type VendorId } from "@/modules/config"
import { VendorOtherDrawerBase } from "./component"

/** The vendor something else is done at. */
type VendorOtherDrawerProps = { readonly vendor: VendorId }

/** What a vendor's phone has no place for, done with the form of its actions. */
export const VendorOtherDrawer = (props: VendorOtherDrawerProps): ReactElement => {
    const t = useTranslations("workbench.stage")
    const isOpen = usePreviewPaneStore((state) => state.pane === "other")
    const close = usePreviewPaneStore((state) => state.close)
    const { isTold, setTold } = useZaloSeenStore()
    return (
        <VendorOtherDrawerBase
            props={{
                vendor: props.vendor,
                isOpen,
                title: t("otherTitle", { vendor: VENDORS[props.vendor].name }),
                closeLabel: t("close"),
                seen: props.vendor === "zalo" ? { label: t("seen"), hint: t("seenHint"), isTold } : null,
            }}
            on={{ close, tellSeen: setTold }}
        />
    )
}
