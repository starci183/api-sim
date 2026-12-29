"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useShops } from "@/hooks/sim"
import { ShopGateBase } from "./component"

/** The gate of the one-shop mode. */
export const ShopGate = (): ReactElement => {
    const t = useTranslations("app.shop.unknown")
    const { isOnlyUnknown } = useShops()
    return (
        <ShopGateBase
            props={{
                isClosed: isOnlyUnknown,
                title: t("title"),
                description: t("description"),
                closeLabel: t("close"),
            }}
        />
    )
}
