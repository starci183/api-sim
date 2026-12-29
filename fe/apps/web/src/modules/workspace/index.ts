import "server-only"
import { getTranslations } from "next-intl/server"
import { VENDOR_NAMES, type VendorId } from "@/modules/config"
import { settingsTabOf, vendorTabHref } from "@/modules/routes"
import type { VendorHeader } from "@/modules/types"

/** The address's query as Next hands it to a page. */
export type SearchParams = Promise<Record<string, string | ReadonlyArray<string> | undefined>>

/** What a vendor page is given. */
export interface VendorPageProps {
    readonly searchParams: SearchParams
}

/** The tab where things are tried out: the first one, and the one for any other word in the address. */
const TRY_TAB = "try"

/** The head of a vendor page: its name and its two tabs, the one that `?tab=` names on screen. */
export const readVendorHeader = async (vendor: VendorId, searchParams: SearchParams): Promise<VendorHeader> => {
    const t = await getTranslations("workbench.workspace")
    const { tab } = await searchParams
    const settings = settingsTabOf(vendor)
    return {
        vendor,
        title: VENDOR_NAMES[vendor],
        tabsLabel: t("tabs", { vendor: VENDOR_NAMES[vendor] }),
        tabs: [
            { id: TRY_TAB, label: t("try"), href: vendorTabHref(vendor, TRY_TAB) },
            { id: settings, label: t("settings"), href: vendorTabHref(vendor, settings) },
        ],
        isSettings: tab === settings,
    }
}
