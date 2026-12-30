"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useCopy } from "@/hooks/reuseables"
import { useAccountCard, useIsVendorDown, useSetupEditor, useSetupRows, useShops, useVendorView } from "@/hooks/sim"
import { useShopScopeStore } from "@/hooks/zustand/shop-scope"
import { callAddressOf, type VendorId } from "@/modules/config"
import { VendorSettingsFormBase } from "./component"

/** The vendor that is set up. */
type VendorSettingsFormProps = {
    readonly vendor: VendorId
    /** True where the vendor's phone stands beside the lists, which already shows the shop. */
    readonly hasPhone?: boolean
}

/** The settings lists of one vendor for the shop on screen, and the small form that changes one value. */
export const VendorSettingsForm = (props: VendorSettingsFormProps): ReactElement | null => {
    const t = useTranslations("workbench.setup")
    const copy = useTranslations("workbench.copy")
    const isDown = useIsVendorDown(props.vendor)
    const { shop } = useShops()
    const { view } = useVendorView(props.vendor)
    const aside = useAccountCard(props.vendor, shop, view)
    const rows = useSetupRows(props.vendor, shop, view)
    const setup = useSetupEditor(props.vendor, shop, view, rows.words)
    const chooseAccount = useShopScopeStore((state) => state.chooseAccount)
    const clipboard = useCopy()
    if (isDown) return null
    return (
        <VendorSettingsFormBase
            props={{
                groups: rows.groups,
                aside: props.hasPhone === true ? null : aside,
                isLoading: shop === undefined || view === undefined,
                editor: setup.editor,
                isPending: setup.isPending,
                words: {
                    save: t("save"),
                    closeLabel: t("close"),
                    pick: t("pick"),
                    removePicture: t("removePicture"),
                    removeAccount: t("removeAccount"),
                    removeSecret: t("removeSecret"),
                    bank: t("bank"),
                    number: t("number"),
                    holder: t("holder"),
                    show: copy("show"),
                    hide: copy("hide"),
                    copy: copy("copy"),
                    copied: copy("copied"),
                },
            }}
            on={{
                press: (id) => {
                    if (!setup.press(id) && view !== undefined)
                        void clipboard.copy(callAddressOf(props.vendor, shop?.id, view.origin))
                },
                toggle: setup.toggle,
                pick: (_, choice) => chooseAccount(choice === "" ? null : choice),
                change: setup.change,
                file: setup.file,
                remove: setup.remove,
                save: setup.save,
                close: setup.close,
            }}
        />
    )
}
