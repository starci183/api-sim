"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useMemo } from "react"
import { useForm, type UseFormReturn } from "react-hook-form"
import { z } from "zod"
import { toStoredPhone } from "@/modules/config"

/** What a person types to make a profile; the email is the part before the fixed ending. */
export interface ProfileValues {
    readonly name: string
    readonly emailName: string
    readonly phone: string
    readonly color: string
}

/** The form that creates and changes a profile. */
export const useProfileForm = (values: ProfileValues): UseFormReturn<ProfileValues> => {
    const t = useTranslations("app.profiles.errors")
    const schema = useMemo(
        () =>
            z.object({
                name: z.string().trim().min(1, t("name")).max(60, t("name")),
                emailName: z
                    .string()
                    .trim()
                    .regex(/^[a-z0-9][a-z0-9._+-]{0,39}$/, t("email")),
                phone: z.string().refine((typed) => /^84\d{9}$/.test(toStoredPhone(typed)), t("phone")),
                color: z.string(),
            }),
        [t],
    )
    return useForm<ProfileValues>({ resolver: zodResolver(schema), values, mode: "onSubmit" })
}
