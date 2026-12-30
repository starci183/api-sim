"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useMemo } from "react"
import { useForm, type UseFormReturn } from "react-hook-form"
import { z } from "zod"
import { MCP_KEY_NAME_MAX } from "@/modules/config"

/** What a person types to make an access key. */
interface McpKeyValues {
    readonly name: string
}

const EMPTY: McpKeyValues = { name: "" }

/** The form that names a new access key. */
export const useMcpKeyForm = (): UseFormReturn<McpKeyValues> => {
    const t = useTranslations("connect.errors")
    const schema = useMemo(
        () =>
            z.object({
                name: z.string().trim().min(1, t("name")).max(MCP_KEY_NAME_MAX, t("nameLong")),
            }),
        [t],
    )
    return useForm<McpKeyValues>({ resolver: zodResolver(schema), defaultValues: EMPTY, mode: "onSubmit" })
}
