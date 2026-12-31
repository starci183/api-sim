import "server-only"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { simTitle } from "@/modules/brand"
import { VENDORS, type VendorId } from "@/modules/config"
import type { ConsentVendorId } from "@/modules/types"

/** The metadata of every page: the marked title, and never indexed. */
export const simMetadata = (title: string): Metadata => ({
    title: { absolute: simTitle(title) },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
})

/**
 * The metadata of one vendor's permission page: its title stands alone, and each language's title starts with the mark that says
 * the page is simulated.
 */
export const consentMetadata = async (vendor: ConsentVendorId): Promise<Metadata> => {
    const t = await getTranslations("app.consent")
    const title = t(`titles.${vendor}`)
    return { ...simMetadata(title), title: { absolute: title } }
}

/** The metadata of one vendor's pages: its name. */
export const vendorMetadata = (vendor: VendorId): Metadata => simMetadata(VENDORS[vendor].name)
