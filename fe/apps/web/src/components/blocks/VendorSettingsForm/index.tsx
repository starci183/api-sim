"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useWatch } from "react-hook-form"
import { useVendorSettingsForm } from "@/hooks/rhf"
import { useIsVendorDown, useVendorSettings, useVendorView } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import { VENDORS, type VendorId } from "@/modules/config"
import type { SimulationSettingField } from "@/modules/types"
import { VendorSettingsFormBase, type SettingsFormField } from "./component"

/** The settings that go with the webhooks; every other one, a new one too, stands with the API's. */
const WEBHOOK_SETTINGS: ReadonlySet<string> = new Set([
    "authMode",
    "webhookApiKey",
    "webhookSecret",
    "eventType",
    "codePrefix",
    "skipWithoutCode",
    "retryOnServerError",
    "verifyToken",
    "instagramCommentId",
    "oaSecretKey",
    "signaturePrefix",
    "webhookSecretToken",
    "signatureKey",
    "signatureEncoding",
])

/** The vendors whose webhook addresses are registered by call: their settings have no address field. */
const REGISTERS_BY_CALL: ReadonlySet<VendorId> = new Set(["kiotviet"])

/** The key each way of proving a SePay webhook uses; only the chosen way's key is shown. */
const KEY_OF_MODE: Readonly<Record<string, string>> = { webhookApiKey: "apikey", webhookSecret: "hmac" }

/** The vendor whose settings are edited. */
type VendorSettingsFormProps = { readonly vendor: VendorId }

/** The settings form of one vendor, made from the fields its view declares. */
export const VendorSettingsForm = (props: VendorSettingsFormProps): ReactElement | null => {
    const t = useTranslations("workbench.settings")
    const copy = useTranslations("workbench.copy")
    const names = useTranslations("vendors")
    const labelsOf = useSlotLabels()
    const isDown = useIsVendorDown(props.vendor)
    const { view, slot, reload } = useVendorView(props.vendor)
    const settings = useVendorSettings(props.vendor)
    const form = useVendorSettingsForm({
        webhookUrl: view?.settings.webhookUrl ?? "",
        values: { ...view?.settings.values },
    })
    const typed = useWatch({ control: form.control })
    const vendor = VENDORS[props.vendor].company
    const nameOf = (path: string, fallback: string): string => {
        const key = `${props.vendor}.${path}`
        return names.has(key) ? names(key) : fallback
    }
    const hintOf = (field: SimulationSettingField): string => {
        const key = `hints.${props.vendor}.${field.key}`
        if (t.has(key)) return t(key)
        return field.kind === "toggle" ? t("toggle") : ""
    }
    const addressHintOf = (id: VendorId, company: string): string => {
        if (id === "google") return t("addressHintGoogle")
        return id === "telegram" ? t("addressHintTelegram") : t("addressHint", { vendor: company })
    }
    const isShown = (field: SimulationSettingField): boolean => {
        const mode = KEY_OF_MODE[field.key]
        return mode === undefined || typed.values?.authMode === mode
    }
    const fieldOf = (field: SimulationSettingField): SettingsFormField => ({
        key: field.key,
        kind: field.kind,
        label: nameOf(`fields.${field.key}`, field.key),
        hint: hintOf(field),
        value: typed.values?.[field.key] ?? "",
        choices: (field.choices ?? []).map((id) => ({ id, label: nameOf(`choices.${field.key}.${id}`, id) })),
    })
    const submit = form.handleSubmit(async (values) => {
        if (await settings.save(values)) form.reset(values)
    })
    if (isDown) return null
    return (
        <VendorSettingsFormBase
            props={{
                words: {
                    form: t("form", { vendor }),
                    webhook: t("webhook"),
                    api: t("api", { vendor }),
                    address: t("address"),
                    addressHint: addressHintOf(props.vendor, vendor),
                    addressError: form.formState.errors.webhookUrl?.message ?? "",
                    save: t("save"),
                    secret: { show: copy("show"), hide: copy("hide"), copy: copy("copy"), copied: copy("copied") },
                },
                data: mapSlot(slot, (read) => {
                    const shown = read.fields.filter((field) => isShown(field))
                    return {
                        webhookUrl: REGISTERS_BY_CALL.has(props.vendor) ? null : (typed.webhookUrl ?? ""),
                        webhook: shown.filter((field) => WEBHOOK_SETTINGS.has(field.key)).map((each) => fieldOf(each)),
                        api: shown.filter((field) => !WEBHOOK_SETTINGS.has(field.key)).map((each) => fieldOf(each)),
                    }
                }),
                labels: labelsOf(""),
                isPending: settings.isPending,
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
