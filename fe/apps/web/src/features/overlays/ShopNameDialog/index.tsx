"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useWatch } from "react-hook-form"
import { useShopCommands, useShops } from "@/hooks/sim"
import { useShopNameForm } from "@/hooks/rhf"
import { useShopDialogStore } from "@/hooks/zustand/shop-dialog"
import { ShopNameDialogBase } from "./component"

/** Naming a new shop, or renaming the one on screen. */
export const ShopNameDialog = (): ReactElement => {
    const t = useTranslations("app.shop")
    const dialog = useShopDialogStore((state) => state.dialog)
    const close = useShopDialogStore((state) => state.close)
    const { shop } = useShops()
    const commands = useShopCommands()
    const isAdding = dialog === "add"
    const form = useShopNameForm({ name: dialog === "rename" ? (shop?.name ?? "") : "" })
    const name = useWatch({ control: form.control, name: "name" })
    const leave = (): void => {
        form.reset({ name: "" })
        close()
    }
    const save = form.handleSubmit(async (values) => {
        const typed = values.name.trim()
        if (isAdding) {
            if (await commands.create(typed)) leave()
            return
        }
        if (shop !== undefined && (await commands.change(shop.id, { name: typed }))) leave()
    })
    return (
        <ShopNameDialogBase
            props={{
                isOpen: dialog === "add" || dialog === "rename",
                title: t(isAdding ? "add.title" : "rename.title"),
                description: t(isAdding ? "add.description" : "rename.description"),
                label: t("nameLabel"),
                save: t(isAdding ? "add.save" : "rename.save"),
                closeLabel: t("close"),
                value: name,
                errorMessage: form.formState.errors.name?.message ?? "",
                isPending: commands.isPending,
            }}
            on={{
                change: (value) => form.setValue("name", value, { shouldValidate: form.formState.isSubmitted }),
                submit: () => void save(),
                close: leave,
            }}
        />
    )
}
