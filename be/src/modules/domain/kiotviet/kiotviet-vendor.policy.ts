import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { appCredentialSettings } from "@modules/platform/simulation"
import type { KiotVietStore } from "./kiotviet.contracts"
import { KIOTVIET_ACTIONS } from "./kiotviet-action.policy"
import { kiotvietNotFound, kiotvietServerError, kiotvietUnauthorized } from "./kiotviet-answer.policy"
import { KIOTVIET_CATALOG_ROUTES } from "./kiotviet-catalog.policy"
import { KIOTVIET_CUSTOMER_ROUTES } from "./kiotviet-customer.policy"
import { KIOTVIET_HOOK_ROUTES, kiotvietTried } from "./kiotviet-hook.policy"
import { KIOTVIET_INVOICE_ROUTES } from "./kiotviet-invoice.policy"
import { KIOTVIET_ORDER_ROUTES } from "./kiotviet-order.policy"
import { kiotvietSeed } from "./kiotviet-seed.policy"
import { kiotvietKeep, kiotvietOwns } from "./kiotviet-shop.policy"
import { KIOTVIET_TOKEN_ROUTE } from "./kiotviet-token.policy"
import { KIOTVIET_WEBHOOK } from "./kiotviet-webhook.policy"

/** KiotViet retail: the Public API and its webhooks. */
export const KIOTVIET_VENDOR: SimulationVendor<KiotVietStore> = {
    id: "kiotviet",
    title: "KiotViet",
    portOffset: 6,
    realHosts: ["public.kiotapi.com", "id.kiotviet.vn"],
    settings: [
        {
            key: "retailer",
            kind: "text",
            identity: true,
            initial: "tiemmau",
            initialElsewhere: { prefix: "cuahang", digits: 6 },
        },
        ...appCredentialSettings({ key: "clientId", prefix: "sim_kv_" }, { key: "clientSecret", prefix: "sim_ks_" }),
        { key: "apiOn", kind: "toggle", initial: "true" },
        { key: "allowOrders", kind: "toggle", initial: "true" },
        { key: "signatureKey", kind: "choice", choices: ["decoded", "text"], initial: "decoded" },
        { key: "signatureEncoding", kind: "choice", choices: ["hex", "base64"], initial: "hex" },
        { key: "signaturePrefix", kind: "toggle", initial: "true" },
    ],
    webhook: KIOTVIET_WEBHOOK,
    webhookTried: kiotvietTried,
    routes: [
        KIOTVIET_TOKEN_ROUTE,
        ...KIOTVIET_CATALOG_ROUTES,
        ...KIOTVIET_CUSTOMER_ROUTES,
        ...KIOTVIET_INVOICE_ROUTES,
        ...KIOTVIET_ORDER_ROUTES,
        ...KIOTVIET_HOOK_ROUTES,
    ],
    actions: KIOTVIET_ACTIONS,
    seed: kiotvietSeed,
    owns: kiotvietOwns,
    keep: kiotvietKeep,
    serverError: kiotvietServerError,
    expiredToken: kiotvietUnauthorized,
    notFound: kiotvietNotFound,
    expireTokens: (state) => {
        state.tokens = []
        return true
    },
}
