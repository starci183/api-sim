"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useWorldFile } from "@/hooks/sim"
import { useShopDialogStore } from "@/hooks/zustand/shop-dialog"
import { ShopSaveDialogBase } from "./component"

/** Saves the present world as a file; the keys go in only when asked, with a warning. */
export const ShopSaveDialog = (): ReactElement => {
    const t = useTranslations("app.shop")
    const dialog = useShopDialogStore((state) => state.dialog)
    const close = useShopDialogStore((state) => state.close)
    const world = useWorldFile()
    const [withKeys, setWithKeys] = useState(false)
    const leave = (): void => {
        setWithKeys(false)
        close()
    }
    return (
        <ShopSaveDialogBase
            props={{
                isOpen: dialog === "save",
                title: t("save.title"),
                description: t("save.description"),
                withKeys: t("save.withKeys"),
                warning: t("save.warning"),
                save: t("save.save"),
                closeLabel: t("close"),
                isWithKeys: withKeys,
                isPending: world.isPending,
            }}
            on={{
                setWithKeys,
                close: leave,
                save: () => void world.save(withKeys).then((done) => (done ? leave() : undefined)),
            }}
        />
    )
}
