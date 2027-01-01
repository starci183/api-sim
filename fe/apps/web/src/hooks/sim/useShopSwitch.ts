"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { useCopy } from "@/hooks/reuseables"
import { useShopDialogStore, type ShopDialog } from "@/hooks/zustand/shop-dialog"
import { shopPictureUrl } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import type { Shop, ShopChoice, ShopMenuWords } from "@/modules/types"
import { useShops } from "./useShops"
import { useViewerRights } from "./useViewerRights"

/** Everything the switch of the bar draws and does. */
export interface ShopSwitchRead {
    readonly words: ShopMenuWords
    readonly shops: ReadonlyArray<ShopChoice>
    readonly current: ShopChoice | undefined
    readonly isOnly: boolean
    readonly isOpen: boolean
    readonly open: (isOpen: boolean) => void
    readonly choose: (id: string) => void
    readonly command: (id: string) => void
}

/** The vendors whose logo the switch may wear, in the order it looks. */
const PICTURED: ReadonlyArray<string> = ["zalo", "meta", "tiktok", "google", "telegram"]

/** The first logo the shop has at one of them: the switch is the simulator's own, so no vendor is its own. */
const pictureOf = (shop: Shop): string | undefined => {
    const logo = PICTURED.map((vendor) => shop.places[vendor]?.logo).find((picture) => typeof picture === "string")
    return typeof logo === "string" ? shopPictureUrl(logo) : undefined
}

const choiceOf = (shop: Shop): ShopChoice => ({ id: shop.id, name: shop.name, picture: pictureOf(shop) })

const DIALOG_COMMANDS: ReadonlyArray<ShopDialog> = ["add", "rename", "remove", "load", "save"]

/** The commands on the whole simulator, which are the operators' alone. */
const OPERATOR_COMMANDS: ReadonlyArray<ShopDialog> = ["load", "save"]

/** The shop switch of the bar: the shops, the chosen one and the commands on them. */
export const useShopSwitch = (): ShopSwitchRead => {
    const t = useTranslations("app.shop")
    const { shops, shop, isOnly, choose } = useShops()
    const { isOperator } = useViewerRights()
    const openDialog = useShopDialogStore((state) => state.open)
    const clipboard = useCopy()
    const [isOpen, setIsOpen] = useState(false)
    const name = shop?.name ?? ""
    const commands = [
        ...DIALOG_COMMANDS.filter((id) => isOperator || !OPERATOR_COMMANDS.includes(id)).map((id) => ({
            id,
            label: t(`commands.${id}`),
        })),
        { id: "link", label: t(clipboard.state === "copied" ? "commands.linkCopied" : "commands.link") },
    ]
    return {
        words: {
            trigger: t("trigger", { name }),
            menu: t("menu"),
            list: t("list"),
            commandsLabel: t("commandsLabel"),
            commands,
        },
        shops: shops.map((each) => choiceOf(each)),
        current: shop === undefined ? undefined : choiceOf(shop),
        isOnly,
        isOpen,
        open: setIsOpen,
        choose: (id) => {
            choose(id)
            setIsOpen(false)
        },
        command: (id) => {
            if (id === "link" && shop !== undefined) {
                const address = `${window.location.origin}${APP_ROUTES.overview}?only=${encodeURIComponent(shop.id)}`
                void clipboard.copy(address)
                return
            }
            const dialog = DIALOG_COMMANDS.find((each) => each === id)
            if (dialog === undefined) return
            setIsOpen(false)
            openDialog(dialog)
        },
    }
}
