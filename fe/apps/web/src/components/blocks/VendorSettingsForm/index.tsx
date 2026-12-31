"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import {
    useIsVendorDown,
    useSetupDrafts,
    useSetupEditor,
    useSetupRows,
    useShops,
    useVendorView,
    useWebhookState,
} from "@/hooks/sim"
import { VENDORS, type VendorId } from "@/modules/config"
import { VendorSettingsFormBase, type VendorSettingsFormView } from "./component"

/** The vendor that is set up. */
type VendorSettingsFormProps = {
    readonly vendor: VendorId
    /** The half of the tab this draws; what the vendor does stands between the two. */
    readonly part: VendorSettingsFormView["part"]
}

/** The words that are the same for every vendor. */
const fixedWords = (
    t: ReturnType<typeof useTranslations<"workbench.setup">>,
    copy: ReturnType<typeof useTranslations<"workbench.copy">>,
) => ({
    placeholder: t("wire.placeholder"),
    connect: t("wire.connect"),
    change: t("wire.change"),
    keysHint: t("keysHint"),
    options: t("options"),
    save: t("save"),
    undo: t("undo"),
    closeLabel: t("close"),
    pick: t("pick"),
    removePicture: t("removePicture"),
    removeAccount: t("removeAccount"),
    removeAccountAsk: t("removeAccountAsk"),
    removeAccountHint: t("removeAccountHint"),
    more: t("more"),
    cancel: t("cancel"),
    removeSecret: t("removeSecret"),
    bank: t("bank"),
    number: t("number"),
    holder: t("holder"),
    show: copy("show"),
    hide: copy("hide"),
    copy: copy("copy"),
    copied: copy("copied"),
})

/** The settings of one vendor for the shop on screen, each value changed where it stands. */
export const VendorSettingsForm = (props: VendorSettingsFormProps): ReactElement | null => {
    const t = useTranslations("workbench.setup")
    const copy = useTranslations("workbench.copy")
    const stands = useTranslations("workbench.workspace.webhook")
    const isDown = useIsVendorDown(props.vendor)
    const webhook = useWebhookState(props.vendor)
    const { shop } = useShops()
    const { view } = useVendorView(props.vendor)
    const rows = useSetupRows(props.vendor, shop, view)
    const typed = useSetupDrafts(props.vendor, shop, view, rows.words)
    const dialog = useSetupEditor(props.vendor, shop, view, rows.words)
    const { company: vendor, keysOnly } = VENDORS[props.vendor]
    // of a vendor the app cannot call, the keys are only kept
    const isCalled = keysOnly !== true && view?.hasApi !== false
    const isLoading = shop === undefined || view === undefined
    if (isDown) return null
    return (
        <VendorSettingsFormBase
            props={{
                vendor: props.vendor,
                part: props.part,
                tab: rows.tab,
                drafts: typed.drafts,
                isLoading,
                hasKeys: isLoading || rows.tab.keys.length > 0,
                editor: dialog.editor,
                fault: dialog.fault,
                isAsking: dialog.isAsking,
                isPending: typed.isPending || dialog.isPending,
                ends: {
                    vendorName: vendor,
                    shopName: shop?.name ?? "",
                    isHooked: webhook === "open",
                    isCalled,
                },
                words: {
                    parts: t("parts"),
                    hooked: webhook === null ? "" : stands(webhook),
                    reaches: t("wire.reaches", { vendor }),
                    hooks: t("wire.hooks", { vendor }),
                    keys: isCalled ? t("wire.calls", { vendor }) : t("keys"),
                    ...fixedWords(t, copy),
                },
            }}
            on={{
                edit: typed.edit,
                undo: typed.undo,
                save: typed.save,
                removeSecret: typed.remove,
                press: dialog.press,
                toggle: dialog.toggle,
                pick: dialog.pick,
                change: dialog.change,
                file: dialog.file,
                remove: dialog.remove,
                confirmRemove: dialog.confirmRemove,
                cancelRemove: dialog.cancelRemove,
                saveDialog: dialog.save,
                close: dialog.close,
            }}
        />
    )
}
