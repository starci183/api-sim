import { createI18nNavigation, type I18nNavigation } from "@starci/next-i18n/navigation"
import { i18n } from "@/modules/i18n"
import type { VendorId } from "@/modules/config"
import { sitePathnameOf } from "./site-path"

/** The locale-aware router, `redirect` and path of the app; it stands here and not in modules/i18n, which the proxy loads. */
export const navigation: I18nNavigation<typeof i18n.locales, typeof i18n.localePrefix> = createI18nNavigation(i18n)

/** Every internal destination the web app links to, named once. */
export const APP_ROUTES = {
    home: "/",
    signin: "/auth/signin",
    signup: "/auth/signup",
    overview: "/overview",
    profiles: "/profiles",
    logs: "/logs",
    connect: "/connect",
    sepay: "/sepay",
    meta: "/meta",
    google: "/google",
    tiktok: "/tiktok",
    zalo: "/zalo",
    haravan: "/haravan",
    sapo: "/sapo",
    telegram: "/telegram",
    kiotviet: "/kiotviet",
    agoda: "/agoda",
    booking: "/booking",
    traveloka: "/traveloka",
    trip: "/trip",
    misa: "/misa",
    ezcloud: "/ezcloud",
    ipos: "/ipos",
    dynamics365: "/dynamics365",
} as const

/** The sign-in screens a vendor shows a person testing another app: the profile is chosen on the screen itself. */
const VENDOR_SIGN_IN_ROUTES: Readonly<Record<string, VendorId>> = {
    "/google/consent": "google",
    "/meta/login": "meta",
    "/tiktok/authorize": "tiktok",
    "/zalo/permission": "zalo",
    "/haravan/permission": "haravan",
    "/sapo/permission": "sapo",
}

/** True for the pages that send nobody to choose a profile first, besides the front door. */
export const isOpenRoute = (pathname: string): boolean =>
    pathname === APP_ROUTES.home || pathname.startsWith("/auth/") || Object.hasOwn(VENDOR_SIGN_IN_ROUTES, pathname)

/** The place of the tool a path lies in, a screen under a vendor's page too; `undefined` for a page no navigation lists. */
export const placeOf = (pathname: string): keyof typeof APP_ROUTES | undefined => {
    const first = `/${pathname.split("/", 2)[1] ?? ""}`
    const isPlace = (id: string): id is keyof typeof APP_ROUTES => Object.hasOwn(APP_ROUTES, id)
    return Object.keys(APP_ROUTES)
        .filter(isPlace)
        .find((id) => id !== "home" && APP_ROUTES[id] === first)
}

/** The tab of a vendor page that holds its settings form. */
export const settingsTabOf = (vendor: VendorId): string => (vendor === "sepay" ? "webhook" : "settings")

/** The address of one screen of a vendor: its tabs live in the URL. */
export const vendorTabHref = (vendor: VendorId, tab: string): string =>
    `${APP_ROUTES[vendor]}?tab=${encodeURIComponent(tab)}`

/** The vendors that have a preview; the others open on their form until they have one too. */
const WITH_PREVIEW: ReadonlySet<VendorId> = new Set([
    "zalo",
    "meta",
    "sepay",
    "google",
    "tiktok",
    "telegram",
    "dynamics365",
    "booking",
    "kiotviet",
    "haravan",
    "sapo",
    "agoda",
    "misa",
    "trip",
    "traveloka",
])

/** True for a vendor whose first tab is its preview. */
export const hasPreview = (vendor: VendorId): boolean => WITH_PREVIEW.has(vendor)

/** The preview of one vendor: its phone, who is played and what the app received. */
export const vendorPreviewHref = (vendor: VendorId): string => `${APP_ROUTES[vendor]}/preview`

/** One screen of a preview that has several; the first one stands at the address of the preview itself. */
export const previewScreenHref = (vendor: VendorId, screen: string): string =>
    screen === "messenger" ? vendorPreviewHref(vendor) : `${vendorPreviewHref(vendor)}/${screen}`

/** Where a vendor opens. */
export const vendorHref = (vendor: VendorId): string =>
    hasPreview(vendor) ? vendorPreviewHref(vendor) : APP_ROUTES[vendor]

/** True for the pages that show phones: they carry no words about what this tool is but its name. */
export const isPreviewRoute = (pathname: string): boolean => pathname.split("/").includes("preview")

/** The log with one line of it open. */
export const logLineHref = (vendor: VendorId, line: string): string =>
    `${APP_ROUTES.logs}?vendor=${vendor}&line=${encodeURIComponent(line)}`

/** The log narrowed to one vendor. */
export const vendorLogHref = (vendor: VendorId): string => `${APP_ROUTES.logs}?vendor=${vendor}`

/** The pages that lead into the tool: nobody is sent back to one after signing in. */
const ENTRANCES: ReadonlySet<string> = new Set([APP_ROUTES.home, APP_ROUTES.signin, APP_ROUTES.signup])

/** The address to go to after signing in: `next` when it stays on this site, the overview for anything else. */
export const safeNextPath = (next: string | undefined): string => {
    const pathname = next === undefined ? undefined : sitePathnameOf(next)
    return next === undefined || pathname === undefined || ENTRANCES.has(pathname) ? APP_ROUTES.overview : next
}

/** The profiles page, remembering where the reader was going. */
export const profilesHref = (next: string): string => `${APP_ROUTES.profiles}?next=${encodeURIComponent(next)}`

/** An entry page, remembering where the reader was going when that is known. */
const entryHref = (page: string, next: string | undefined): string =>
    next === undefined ? page : `${page}?next=${encodeURIComponent(next)}`

/** The sign-in page, remembering where the reader was going. */
export const signInHref = (next: string | undefined): string => entryHref(APP_ROUTES.signin, next)

/** The sign-up page, remembering where the reader was going. */
export const signUpHref = (next: string | undefined): string => entryHref(APP_ROUTES.signup, next)
