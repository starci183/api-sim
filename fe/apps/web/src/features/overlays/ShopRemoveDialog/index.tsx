"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useShopCommands, useShops } from "@/hooks/sim"
import { useShopDialogStore } from "@/hooks/zustand/shop-dialog"
import { ShopRemoveDialogBase } from "./component"

/** Asks before a shop goes, and says what goes with it. The last shop cannot be deleted. */
export const ShopRemoveDialog = (): ReactElement => {
    const t = useTranslations("app.shop.remove")
    const dialog = useShopDialogStore((state) => state.dialog)
    const close = useShopDialogStore((state) => state.close)
    const { shop, shops } = useShops()
    const commands = useShopCommands()
    const name = shop?.name ?? ""
    const isLast = shops.length <= 1
    return (
        <ShopRemoveDialogBase
            props={{
                isOpen: dialog === "remove",
                title: t("title", { name }),
                description: t(isLast ? "last" : "description"),
                confirm: t("confirm"),
                cancel: t("cancel"),
                isBlocked: isLast,
            }}
            on={{
                close,
                confirm: async () => {
                    if (shop === undefined) return false
                    const done = await commands.remove(shop.id)
                    if (done) close()
                    return done
                },
            }}
        />
    )
}
