import "server-only"
import { getTranslations } from "next-intl/server"
import { VENDORS, type VendorId } from "@/modules/config"
import { hasPreview, settingsTabOf, vendorPreviewHref, vendorTabHref } from "@/modules/routes"
import type { VendorHeader } from "@/modules/types"

/** The address's query as Next hands it to a page. */
export type SearchParams = Promise<Record<string, string | ReadonlyArray<string> | undefined>>

/** What a vendor page is given. */
export interface VendorPageProps {
    readonly searchParams: SearchParams
}

/** The tab where things are tried out: the first one, and the one for any other word in the address. */
const TRY_TAB = "try"

/** The head of a vendor with a preview, which has an address of its own; the vendor's plain address is its settings. */
const previewHeader = async (vendor: VendorId, isSettings: boolean): Promise<VendorHeader> => {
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
        isSettings,
        previewTitle: t("setup.preview"),
    }
}

/** The head of a vendor's preview. */
export const readPreviewHeader = (vendor: VendorId): Promise<VendorHeader> => previewHeader(vendor, false)

/** The head of a vendor page: its name and its two tabs, the one that `?tab=` names on screen. */
export const readVendorHeader = async (vendor: VendorId, searchParams: SearchParams): Promise<VendorHeader> => {
    if (hasPreview(vendor)) return previewHeader(vendor, true)
    const t = await getTranslations("workbench.workspace")
    const setup = await getTranslations("workbench.setup")
    const { tab } = await searchParams
    const settings = settingsTabOf(vendor)
    return {
        vendor,
        title: VENDORS[vendor].name,
        tabsLabel: t("tabs", { vendor: VENDORS[vendor].name }),
        tabs: [
            { id: TRY_TAB, label: t("try"), href: vendorTabHref(vendor, TRY_TAB) },
            { id: settings, label: t("settings"), href: vendorTabHref(vendor, settings) },
        ],
        isSettings: tab === settings,
        previewTitle: setup("preview"),
    }
}
