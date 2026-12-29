import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { appCredentialSettings } from "@modules/platform/simulation"
import type { SapoStore } from "./sapo.contracts"
import { SAPO_ACCOUNT } from "./sapo.templates"
import { SAPO_ACTIONS } from "./sapo-action.policy"
import { sapoNotFound, sapoServerError, sapoUnauthorized } from "./sapo-answer.policy"
import { SAPO_CUSTOMER_ROUTES } from "./sapo-customer.policy"
import { SAPO_HOOK_ROUTES } from "./sapo-hook.policy"
import { SAPO_OAUTH_ROUTES } from "./sapo-oauth.policy"
import { SAPO_ORDER_ROUTES } from "./sapo-order.policy"
import { SAPO_PRODUCT_ROUTES } from "./sapo-product.policy"
import { sapoDress, sapoSeed } from "./sapo-seed.policy"
import { sapoKeep, sapoOwns } from "./sapo-shop.policy"
import { SAPO_STORE_ROUTES } from "./sapo-store-info.policy"
import { SAPO_WEBHOOK } from "./sapo-webhook.policy"

/** Sapo: the admin API of a store's own host, its private app, OAuth and webhooks made by calls. */
export const SAPO_VENDOR: SimulationVendor<SapoStore> = {
    id: "sapo",
    title: "Sapo",
    portOffset: 8,
    // A real store's host is `<store>.mysapo.net`; the guard matches whole names, so only the portal's are listed.
    realHosts: ["mysapo.net", "sapo.vn", "developers.sapo.vn"],
    settings: [
        { key: "apiKey", kind: "text", identity: true, initial: { prefix: "sim_sp_", hex: 16 } },
        { key: "apiSecret", kind: "secret", initial: { prefix: "sim_sps_", hex: 32 } },
        ...appCredentialSettings({ key: "clientId", prefix: "sim_spa_" }, { key: "clientSecret", prefix: "sim_spas_" }),
        { key: "signWebhooks", kind: "toggle", initial: "false" },
    ],
    webhook: SAPO_WEBHOOK,
    account: SAPO_ACCOUNT,
    routes: [
        ...SAPO_OAUTH_ROUTES,
        ...SAPO_STORE_ROUTES,
        ...SAPO_ORDER_ROUTES,
        ...SAPO_CUSTOMER_ROUTES,
        ...SAPO_PRODUCT_ROUTES,
        ...SAPO_HOOK_ROUTES,
    ],
    actions: SAPO_ACTIONS,
    seed: sapoSeed,
    owns: sapoOwns,
    dress: sapoDress,
    keep: sapoKeep,
    serverError: sapoServerError,
    expiredToken: sapoUnauthorized,
    notFound: sapoNotFound,
    // Sapo's keys and tokens have no refresh: in mode `expired` every call is refused while the mode lasts.
    expireTokens: () => false,
}
