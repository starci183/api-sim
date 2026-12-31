import "server-only"
import { getTranslations } from "next-intl/server"
import { VENDORS, type VendorId } from "@/modules/config"
import { settingsTabOf, vendorPreviewHref, vendorTabHref } from "@/modules/routes"
import type { VendorHeader } from "@/modules/types"

/** The address's query as Next hands it to a page. */
export type SearchParams = Promise<Record<string, string | ReadonlyArray<string> | undefined>>

/** The head of a vendor's preview and of its settings: its name and the two tabs, each with an address of its own. */
export const readVendorHeader = async (vendor: VendorId): Promise<VendorHeader> => {
    const t = await getTranslations("workbench")
    const settings = settingsTabOf(vendor)
    return {
        vendor,
        title: VENDORS[vendor].name,
        tabsLabel: t("workspace.tabs", { vendor: VENDORS[vendor].name }),
        tabs: [
            { id: "preview", label: t("stage.tab"), href: vendorPreviewHref(vendor) },
            { id: settings, label: t("workspace.settings"), href: vendorTabHref(vendor, settings) },
        ],
        previewTitle: t("setup.preview", { vendor: VENDORS[vendor].name }),
    }
}
