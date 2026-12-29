"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useMemo } from "react"
import { useForm, type UseFormReturn } from "react-hook-form"
import { z } from "zod"
import { SHOP_LIMITS } from "@/modules/config"

/** What a person types to name a shop. */
export interface ShopNameValues {
    readonly name: string
}

/** The form that names a new shop or renames one. */
export const useShopNameForm = (values: ShopNameValues): UseFormReturn<ShopNameValues> => {
    const t = useTranslations("app.shop")
    const schema = useMemo(
        () =>
            z.object({
                name: z.string().trim().min(1, t("nameError")).max(SHOP_LIMITS.name, t("nameError")),
            }),
        [t],
    )
    return useForm<ShopNameValues>({ resolver: zodResolver(schema), values, mode: "onSubmit" })
}
