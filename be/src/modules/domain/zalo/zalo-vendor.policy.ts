import { SAMPLE_SHOP_COPY, type SimulationVendor } from "@modules/platform/simulation-vendor"
import { appCredentialSettings } from "@modules/platform/simulation"
import type { ZaloStore } from "./zalo-store.contracts"
import { ZALO_ACTIONS } from "./zalo-action.policy"
import { zaloExpired, zaloNotFound, zaloServerError } from "./zalo-answer.policy"
import { ZALO_AUTHORIZE_ROUTE } from "./zalo-authorize.policy"
import { ZALO_MESSAGE_ROUTE } from "./zalo-message.policy"
import { ZALO_OA_ROUTES } from "./zalo-oa.policy"
import { ZALO_RECENT_ROUTES } from "./zalo-recent.policy"
import { zaloDress, zaloSeed } from "./zalo-seed.policy"
import { zaloKeep, zaloOwns, zaloTell } from "./zalo-shop.policy"
import { ZALO_TOKEN_ROUTE } from "./zalo-token.policy"
import { ZALO_UPLOAD_ROUTES } from "./zalo-upload.policy"
import { ZALO_WEBHOOK } from "./zalo-webhook.policy"
import { ZALO_ZBS_ROUTES } from "./zalo-zbs.policy"

/** Zalo: the Official Account API, its OAuth, ZBS template messages and webhooks. */
export const ZALO_VENDOR: SimulationVendor<ZaloStore> = {
    id: "zalo",
    title: "Zalo",
    portOffset: 4,
    realHosts: ["openapi.zalo.me", "oauth.zaloapp.com", "business.openapi.zalo.me"],
    settings: [
        ...appCredentialSettings({ key: "appId", prefix: "sim_za_" }, { key: "appSecret", prefix: "sim_zs_" }),
        { key: "oaSecretKey", kind: "secret", initial: { prefix: "sim_zk_", hex: 32 } },
        { key: "signaturePrefix", kind: "toggle", initial: "true" },
        { key: "listSharesMessageId", kind: "toggle", initial: "true" },
        { key: "listTooFast", kind: "toggle", initial: "false" },
    ],
    webhook: ZALO_WEBHOOK,
    account: {
        shows: ["logo", "cover", "greeting", "verified", "kind", "description", "followers"],
        fields: [],
        sample: {
            description: SAMPLE_SHOP_COPY.description,
            greeting: SAMPLE_SHOP_COPY.greeting,
            followers: 1,
            verified: true,
        },
    },
    routes: [
        ZALO_AUTHORIZE_ROUTE,
        ZALO_TOKEN_ROUTE,
        ...ZALO_OA_ROUTES,
        ZALO_MESSAGE_ROUTE,
        ...ZALO_RECENT_ROUTES,
        ...ZALO_UPLOAD_ROUTES,
        ...ZALO_ZBS_ROUTES,
    ],
    actions: ZALO_ACTIONS,
    seed: zaloSeed,
    owns: zaloOwns,
    dress: zaloDress,
    keep: zaloKeep,
    tell: zaloTell,
    chatPlaces: ["zalo"],
    serverError: zaloServerError,
    expiredToken: zaloExpired,
    notFound: zaloNotFound,
    expireTokens: (state) => {
        if (state.tokens) state.tokens.accessValid = false
        return true
    },
}
