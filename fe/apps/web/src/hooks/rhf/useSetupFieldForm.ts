"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useMemo } from "react"
import { useForm, type UseFormReturn } from "react-hook-form"
import { z } from "zod"
import { SHOP_LIMITS } from "@/modules/config"
import type { SetupOwnRule } from "@/modules/types"

/** What a person types to change one value. */
export interface SetupFieldValues {
    readonly value: string
    readonly number: string
    readonly holder: string
}

/** The rule of one value by its field. */
const ruleOf = (field: string, message: (key: string) => string) => {
    const text = (max: number, min = 0) => z.string().trim().min(min, message("required")).max(max, message("long"))
    if (field === "name") return text(SHOP_LIMITS.name, 1)
    if (field === "kind") return text(SHOP_LIMITS.kind)
    if (field === "description") return text(SHOP_LIMITS.description)
    if (field === "greeting") return text(SHOP_LIMITS.greeting)
    if (field === "address") return text(SHOP_LIMITS.address)
    if (field === "handle") return text(SHOP_LIMITS.handle)
    if (field === "phone")
        return z
            .string()
            .refine(
                (typed) => typed === "" || /^84\d{9}$/.test(typed.replaceAll(/[\s.+-]/g, "").replace(/^0/, "84")),
                message("phone"),
            )
    if (field === "followers") {
        return z
            .string()
            .refine((typed) => /^\d{1,9}$/.test(typed) && Number(typed) <= SHOP_LIMITS.followers, message("number"))
    }
    return z.string()
}

/** The least length the server takes for a secret of an account. */
const SECRET_MIN = 8

/** Whether a typed value holds the vendor's own rule. */
const holdsOwnRule = (own: SetupOwnRule, typed: string): boolean => {
    // an untouched box of a secret is left as it is
    if (own.isSecret && typed === "") return true
    if (own.isSecret && typed.length < SECRET_MIN) return false
    return new RegExp(own.pattern).test(typed)
}

/** The form of the small dialog that changes one value of a tab. */
export const useSetupFieldForm = (
    field: string,
    values: SetupFieldValues,
    own?: SetupOwnRule,
): UseFormReturn<SetupFieldValues> => {
    const t = useTranslations("workbench.setup.errors")
    const schema = useMemo(
        () =>
            z
                .object({
                    value:
                        own === undefined
                            ? ruleOf(field, t)
                            : z
                                  .string()
                                  .trim()
                                  .refine((typed) => holdsOwnRule(own, typed), own.message),
                    number: z.string(),
                    holder: z.string().max(SHOP_LIMITS.holder, t("long")),
                })
                .superRefine((read, context) => {
                    if (field !== "bank" || /^\d{6,19}$/.test(read.number)) return
                    context.addIssue({ code: "custom", path: ["number"], message: t("account") })
                }),
        [field, t, own],
    )
    return useForm<SetupFieldValues>({ resolver: zodResolver(schema), values, mode: "onSubmit" })
}
