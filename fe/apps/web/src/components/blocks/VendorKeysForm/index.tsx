"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useWatch } from "react-hook-form"
import { useVendorSettingsForm } from "@/hooks/rhf"
import { useVendorSettings, useVendorView } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import { VendorKeysFormBase } from "./component"

/** The vendor whose keys are kept. */
type VendorKeysFormProps = { readonly vendor: VendorId }

/** The key pair of one vendor, kept for the current shop. */
export const VendorKeysForm = (props: VendorKeysFormProps): ReactElement => {
    const t = useTranslations("workbench.settings")
    const copy = useTranslations("workbench.copy")
    const names = useTranslations("vendors")
    const labelsOf = useSlotLabels()
    const { view, slot, reload } = useVendorView(props.vendor)
    const settings = useVendorSettings(props.vendor)
    const form = useVendorSettingsForm({ webhookUrl: "", values: { ...view?.settings.values } })
    const typed = useWatch({ control: form.control })
    const submit = form.handleSubmit(async (values) => {
        if (await settings.save(values)) form.reset(values)
    })
    return (
        <VendorKeysFormBase
            props={{
                title: t("keys"),
                save: t("save"),
                secret: { show: copy("show"), hide: copy("hide"), copy: copy("copy"), copied: copy("copied") },
                data: mapSlot(slot, (read) =>
                    read.fields.map((field) => ({
                        key: field.key,
                        kind: field.kind,
                        label: names(`${props.vendor}.fields.${field.key}`),
                        value: typed.values?.[field.key] ?? "",
                    })),
                ),
                labels: labelsOf(""),
                isPending: settings.isPending,
            }}
            on={{
                field: (key, value) =>
                    form.setValue("values", { ...form.getValues("values"), [key]: value }, { shouldDirty: true }),
                submit: () => void submit(),
                retry: reload,
            }}
        />
    )
}
