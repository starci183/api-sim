import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { SepayState } from "./sepay.contracts"
import { SEPAY_ACTIONS } from "./sepay-action.policy"
import { sepayNotFound, sepayServerError, sepayUnauthorized } from "./sepay-answer.policy"
import { SEPAY_ROUTES } from "./sepay-api.policy"
import { SEPAY_V2_ROUTES } from "./sepay-v2-api.policy"
import { sepayV2ServerError, sepayV2Unauthorized } from "./sepay-v2-answer.policy"
import { sepayHeard } from "./sepay-v2-webhook.policy"
import { sepayDress, sepaySeed } from "./sepay-seed.policy"
import { sepayOwns, sepayParts, sepayTell } from "./sepay-shop.policy"
import { SEPAY_CODE_PREFIX } from "./sepay.templates"
import { SEPAY_WEBHOOK } from "./sepay-webhook.policy"

/** SePay: bank transfers, their webhook and the user API. */
export const SEPAY_VENDOR: SimulationVendor<SepayState> = {
    id: "sepay",
    title: "SePay",
    portOffset: 0,
    realHosts: ["my.sepay.vn", "userapi.sepay.vn"],
    settings: [
        { key: "apiToken", kind: "secret", identity: true, initial: { prefix: "sim_sepay_", hex: 32 } },
        { key: "authMode", kind: "choice", choices: ["none", "apikey", "hmac"], initial: "apikey" },
        { key: "webhookApiKey", kind: "secret", initial: { prefix: "sim_key_", hex: 32 } },
        { key: "webhookSecret", kind: "secret", initial: { prefix: "sim_whsec_", hex: 32 } },
        { key: "eventType", kind: "choice", choices: ["all", "in", "out"], initial: "all" },
        { key: "codePrefix", kind: "text", initial: SEPAY_CODE_PREFIX },
        { key: "skipWithoutCode", kind: "toggle", initial: "false" },
        { key: "retryOnServerError", kind: "toggle", initial: "false" },
    ],
    webhook: SEPAY_WEBHOOK,
    routes: [...SEPAY_ROUTES, ...SEPAY_V2_ROUTES],
    webhookTried: sepayHeard,
    actions: SEPAY_ACTIONS,
    seed: sepaySeed,
    owns: sepayOwns,
    parts: sepayParts,
    dress: sepayDress,
    tell: sepayTell,
    serverError: (request) => (request.path.startsWith("/v2/") ? sepayV2ServerError() : sepayServerError()),
    expiredToken: (request) => (request.path.startsWith("/v2/") ? sepayV2Unauthorized() : sepayUnauthorized()),
    notFound: sepayNotFound,
    // SePay has no token refresh: every token route stays refused while the mode lasts
    expireTokens: () => false,
}
