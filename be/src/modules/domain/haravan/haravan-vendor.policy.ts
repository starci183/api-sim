import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { appCredentialSettings } from "@modules/platform/simulation"
import type { HaravanStore } from "./haravan.contracts"
import { HARAVAN_ACCOUNT } from "./haravan.templates"
import { HARAVAN_ACTIONS } from "./haravan-action.policy"
import { haravanNotFound, haravanServerError, haravanUnauthorized } from "./haravan-answer.policy"
import { HARAVAN_CUSTOMER_ROUTES } from "./haravan-customer.policy"
import { HARAVAN_ORDER_ROUTES } from "./haravan-order.policy"
import { HARAVAN_PRODUCT_ROUTES } from "./haravan-product.policy"
import { haravanDress, haravanSeed } from "./haravan-seed.policy"
import { haravanExpire, haravanKeep, haravanOwns } from "./haravan-shop.policy"
import { HARAVAN_SHOP_ROUTE } from "./haravan-shop-info.policy"
import { HARAVAN_SUBSCRIBE_ROUTES, haravanHeard } from "./haravan-subscribe.policy"
import { HARAVAN_ACCOUNT_ROUTES } from "./haravan-token.policy"
import { HARAVAN_WEBHOOK } from "./haravan-webhook.policy"

/** Haravan: the commerce API, its sign-in, the private token and webhooks. */
export const HARAVAN_VENDOR: SimulationVendor<HaravanStore> = {
    id: "haravan",
    title: "Haravan",
    portOffset: 7,
    realHosts: ["apis.haravan.com", "accounts.haravan.com", "webhook.haravan.com"],
    settings: [
        { key: "accessToken", kind: "secret", identity: true, initial: { prefix: "sim_hrv_", hex: 48 } },
        { key: "webhookSecret", kind: "secret", initial: { prefix: "sim_hrw_", hex: 32 } },
        ...appCredentialSettings({ key: "appId", prefix: "sim_hra_" }, { key: "appSecret", prefix: "sim_hrs_" }),
        { key: "verifyToken", kind: "text", initial: { prefix: "sim_hrt_", hex: 16 } },
    ],
    webhook: HARAVAN_WEBHOOK,
    account: HARAVAN_ACCOUNT,
    routes: [
        ...HARAVAN_ACCOUNT_ROUTES,
        HARAVAN_SHOP_ROUTE,
        ...HARAVAN_ORDER_ROUTES,
        ...HARAVAN_CUSTOMER_ROUTES,
        ...HARAVAN_PRODUCT_ROUTES,
        ...HARAVAN_SUBSCRIBE_ROUTES,
    ],
    actions: HARAVAN_ACTIONS,
    seed: haravanSeed,
    owns: haravanOwns,
    dress: haravanDress,
    keep: haravanKeep,
    webhookTried: haravanHeard,
    serverError: haravanServerError,
    expiredToken: haravanUnauthorized,
    notFound: haravanNotFound,
    expireTokens: haravanExpire,
}
