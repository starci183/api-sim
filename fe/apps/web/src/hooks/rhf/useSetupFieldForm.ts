"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useMemo } from "react"
import { useForm, type UseFormReturn } from "react-hook-form"
import { z } from "zod"
import { SHOP_LIMITS } from "@/modules/config"

/** What a person types to change one bank account. */
export interface SetupFieldValues {
    readonly value: string
    readonly number: string
    readonly holder: string
}

/** The form of the small dialog that adds or changes a bank account. */
export const useSetupFieldForm = (values: SetupFieldValues): UseFormReturn<SetupFieldValues> => {
    const t = useTranslations("workbench.setup.errors")
    const schema = useMemo(
        () =>
            z.object({
                value: z.string(),
                number: z.string().regex(/^\d{6,19}$/, t("account")),
                holder: z.string().max(SHOP_LIMITS.holder, t("long")),
            }),
        [t],
    )
    return useForm<SetupFieldValues>({ resolver: zodResolver(schema), values, mode: "onSubmit" })
}
