/** The only process-environment reader in the web app. Every value has a local default, so a first run needs no env file. */
import type { NextMonitorConfig } from "@starci/monitor/next"

export {
    EMAIL_ENDING,
    API_VENDOR_IDS,
    isVendorId,
    PROFILE_COLORS,
    PROFILE_TONES,
    personToneOf,
    shortNameOf,
    toStoredPhone,
    VENDOR_GROUPS,
    VENDOR_IDS,
    VENDORS,
    callAddressOf,
    vendorPublicUrl,
    type VendorGroupId,
    type KeyVendorId,
    type VendorId,
} from "./vendors"
export { amountDigits } from "./amount"
export { shopDate, shopShortDay, shopTime } from "./shop-time"
export { CONSENT_VENDORS, META_DEFAULT_SCOPES, scopeKey, scopeName } from "./consent"
export { GREETING_SLOT, SAMPLE_TAB_NAMES, WEBHOOK_SAMPLES, type SampledVendorId } from "./samples"
export {
    shopPictureUrl,
    SHOP_BANKS,
    SHOP_LIMITS,
    SHOP_PICTURE_BYTES,
    SHOP_PICTURE_TYPES,
    SHOP_TONE,
    WORLD_FILE_BYTES,
} from "./shops"
export { PROFILE_FIELD_KINDS, SETUP_SECTIONS, type ProfileFieldName, type SetupSection } from "./setup"
export { NO_ANSWER, WEBHOOK_WAIT_MS } from "./waits"
export { MCP_KEY_LIMIT, MCP_KEY_NAME_MAX, MCP_SERVER_NAME, MCP_TOOL_NAMES } from "./mcp"

const read = (value: string | undefined, fallback: string): string =>
    value === undefined || value === "" ? fallback : value

/** A setting that may be left out; an empty one is left out too. */
const optional = (value: string | undefined): string | undefined => (value === "" ? undefined : value)

/** What the web app is monitored with, on the server and in the browser; without a tracker address nothing is sent. */
export const monitorConfig = (): NextMonitorConfig => ({
    app: "api-sim",
    web: "web",
    env: optional(process.env.NEXT_PUBLIC_APP_ENV) ?? "unknown",
    version: optional(process.env.NEXT_PUBLIC_APP_BUILD_VERSION) ?? "unversioned",
    commit: optional(process.env.NEXT_PUBLIC_APP_COMMIT) ?? "unknown",
    dsn: optional(process.env.NEXT_PUBLIC_GLITCHTIP_DSN),
})

/** The public origin used for metadata. */
export const siteUrl = (): string => read(process.env.NEXT_PUBLIC_SITE_URL, "http://127.0.0.1:4900")

/** The public origin of the API whose auth doors modules/auth calls; the browser holds no credential of its own. */
export const apiUrl = (): string => read(process.env.NEXT_PUBLIC_API_URL, "http://127.0.0.1:4901")

/** The address of the MCP door an AI program calls with its access key. */
export const mcpUrl = (): string => `${apiUrl()}/mcp`

/** The public origin of the documentation site. */
const docsUrl = (): string => read(process.env.NEXT_PUBLIC_DOCS_URL, "https://doc.api-sim.starci.org")

/** The documentation in one language: the site answers under `/vi` and `/en`. */
export const docsHref = (locale: string): string => `${docsUrl()}/${locale}`

/** The source code of the tool. */
export const REPOSITORY_URL = "https://github.com/starci183/api-sim"

/** Where the app's own pictures are served from. */
export const staticsUrl = (): string =>
    read(process.env.NEXT_PUBLIC_STATICS_URL, "http://127.0.0.1:4993/api-sim-dev-app/statics")

/** Where the control API listens; the proxy forwards `/_sim` there. Read at run time, never inlined into a build. */
export const simApiOrigin = (): string => read(process.env.SIM_API_ORIGIN, "http://127.0.0.1:4901")

/** One extra host name the web answers to beside this computer's own, or an empty string. */
export const simPublicHost = (): string => read(process.env.SIM_PUBLIC_HOST, "")
export { AGODA_ICONS } from "./agoda-icons"
export { HOTEL_GLYPHS, type HotelGlyphName } from "./hotel-glyphs"
export { KIOTVIET_GLYPHS } from "./kiotviet-glyphs"
export type { KiotVietGlyphName } from "./kiotviet-glyphs"
export { filled, kiotvietOf, moneyOf, productsFound } from "./kiotviet-text"
export { SORTS, foundCustomers, foundInvoices, foundProducts, isFindable } from "./kiotviet-find"
export { HARAVAN_UI } from "./haravan-classes"
export { haravanMoney, haravanWhen } from "./haravan-words"
export { SAPO_UI } from "./sapo-classes"
export { sapoMoney, sapoMoment } from "./sapo-words"
