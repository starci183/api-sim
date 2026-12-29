"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useMemo } from "react"
import { useForm, type UseFormReturn } from "react-hook-form"
import { z } from "zod"

/** The webhook address and the test values of one vendor, as the form holds them. */
export interface VendorSettingsValues {
    readonly webhookUrl: string
    readonly values: Record<string, string>
}

/** The settings form of one vendor. The poll that brings `values` keeps what the reader has already typed. */
export const useVendorSettingsForm = (values: VendorSettingsValues): UseFormReturn<VendorSettingsValues> => {
    const t = useTranslations("workbench.settings")
    const schema = useMemo(
        () =>
            z.object({
                webhookUrl: z
                    .string()
                    .trim()
                    .refine((text) => text === "" || /^https?:\/\/\S+$/.test(text), t("badUrl")),
                values: z.record(z.string(), z.string()),
            }),
        [t],
    )
    return useForm<VendorSettingsValues>({
        resolver: zodResolver(schema),
        values,
        resetOptions: { keepDirtyValues: true },
        mode: "onSubmit",
    })
}
