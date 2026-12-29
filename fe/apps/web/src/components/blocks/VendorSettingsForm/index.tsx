"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useWatch } from "react-hook-form"
import { useVendorSettingsForm } from "@/hooks/rhf"
import { useVendorSettings, useVendorView } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import { VendorSettingsFormBase } from "./component"

/** The vendor whose settings are edited. */
type VendorSettingsFormProps = { readonly vendor: VendorId }

/** The settings form of one vendor, made from the fields its view declares. */
export const VendorSettingsForm = (props: VendorSettingsFormProps): ReactElement => {
    const t = useTranslations("app.settings")
    const names = useTranslations("vendors")
    const labelsOf = useSlotLabels()
    const { view, slot, reload } = useVendorView(props.vendor)
    const settings = useVendorSettings(props.vendor)
    const [isSaved, setIsSaved] = useState(false)
    const form = useVendorSettingsForm({
        webhookUrl: view?.settings.webhookUrl ?? "",
        values: { ...view?.settings.values },
    })
    const typed = useWatch({ control: form.control })
    const label = (path: string, fallback: string): string => (names.has(path) ? names(path) : fallback)
    const submit = form.handleSubmit(async (values) => {
        const done = await settings.save(values)
        if (done) form.reset(values)
        setIsSaved(done)
    })
    const data = mapSlot(slot, (read) => ({
        webhookUrl: typed.webhookUrl ?? "",
        fields: read.fields.map((field) => ({
            key: field.key,
            kind: field.kind,
            label: label(`${props.vendor}.fields.${field.key}`, field.key),
            value: typed.values?.[field.key] ?? "",
            choices: (field.choices ?? []).map((choice) => ({
                id: choice,
                label: label(`${props.vendor}.choices.${field.key}.${choice}`, choice),
            })),
        })),
    }))
    return (
        <VendorSettingsFormBase
            props={{
                words: {
                    title: t("title"),
                    webhookLabel: t("webhookLabel"),
                    webhookHint: t("webhookHint"),
                    webhookError: form.formState.errors.webhookUrl?.message ?? "",
                    save: t("save"),
                    saved: t("saved"),
                    toggleHint: t("toggleHint"),
                    secret: {
                        show: t("show"),
                        hide: t("hide"),
                        copy: t("copy"),
                        copied: t("copied"),
                        copyError: t("copyError"),
                    },
                },
                data,
                labels: labelsOf(t("empty")),
                isPending: settings.isPending,
                isSaved: isSaved && !form.formState.isDirty,
                problem: settings.problem?.message ?? "",
            }}
            on={{
                webhook: (value) => form.setValue("webhookUrl", value, { shouldDirty: true }),
                field: (key, value) =>
                    form.setValue("values", { ...form.getValues("values"), [key]: value }, { shouldDirty: true }),
                submit: () => void submit(),
                retry: reload,
            }}
        />
    )
}
