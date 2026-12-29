import "server-only"
import { getTranslations } from "next-intl/server"
import { VENDOR_NAMES, type VendorId } from "@/modules/config"
import { vendorTabHref } from "@/modules/routes"

/** One screen of a vendor: a tab in the address. */
interface VendorScreenTab {
    readonly id: string
    readonly label: string
    readonly href: string
}

/** The head of a vendor page: its name and its screens as tabs. */
export interface VendorHeader {
    readonly title: string
    readonly tabsLabel: string
    readonly tabs: ReadonlyArray<VendorScreenTab>
    /** The id of the tab on screen. */
    readonly selectedTab: string
    /** What a screen with nothing to show says. */
    readonly emptyScreen: string
}

/** The address's query as Next hands it to a page. */
type SearchParams = Promise<Record<string, string | ReadonlyArray<string> | undefined>>

/** What a vendor page is given. */
export interface VendorPageProps {
    readonly searchParams: SearchParams
}

/**
 * The head of a vendor page for its screens. A screen's label is `vendors.<vendor>.screens.<id>` in that vendor's
 * catalog. The first one unless `?tab=` names another is shown.
 */
export const readVendorHeader = async (
    vendor: VendorId,
    screens: readonly [string, ...ReadonlyArray<string>],
    searchParams: SearchParams,
): Promise<VendorHeader> => {
    const t = await getTranslations()
    const { tab } = await searchParams
    return {
        title: VENDOR_NAMES[vendor],
        tabsLabel: t("app.workspace.tabs"),
        tabs: screens.map((id) => ({
            id,
            label: id === "settings" ? t("app.workspace.screens.settings") : t(`vendors.${vendor}.screens.${id}`),
            href: vendorTabHref(vendor, id),
        })),
        emptyScreen: t("app.workspace.empty"),
        selectedTab: screens.find((id) => id === tab) ?? screens[0],
    }
}

/** What a vendor sign-in screen says. */
export interface VendorSignInScreen {
    readonly title: string
    /** The `?request=` of the address in one sentence. */
    readonly requestLine: string
}

/** Reads the head of a vendor sign-in screen from the address's query. */
export const readVendorSignIn = async (vendor: VendorId, searchParams: SearchParams): Promise<VendorSignInScreen> => {
    const t = await getTranslations("app.consent")
    const { request } = await searchParams
    return {
        title: t(`titles.${vendor}`),
        requestLine: typeof request === "string" && request !== "" ? t("request", { id: request }) : t("noRequest"),
    }
}
