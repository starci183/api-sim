import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { appCredentialSettings } from "@modules/platform/simulation"
import type { ExpediaState } from "./expedia.contracts"
import { EXPEDIA_ACTIONS } from "./expedia-action.policy"
import { expediaExpired, expediaNotFound, expediaServerError } from "./expedia-answer.policy"
import { EXPEDIA_GRAPHQL_ROUTE } from "./expedia-graphql.policy"
import { expediaDress, expediaSeed } from "./expedia-seed.policy"
import { expediaKeep, expediaOwns } from "./expedia-shop.policy"
import { EXPEDIA_TOKEN_ROUTE } from "./expedia-token.policy"
import { EXPEDIA_WEBHOOK, expediaWebhookTried } from "./expedia-webhook.policy"

/** Expedia Group: the lodging supply APIs of one property, its reservations, messages, reviews and notifications. */
export const EXPEDIA_VENDOR: SimulationVendor<ExpediaState> = {
    id: "expedia",
    title: "Expedia",
    portOffset: 15,
    realHosts: ["api.expediagroup.com", "api.sandbox.expediagroup.com"],
    account: {
        shows: ["logo", "address"],
        fields: [
            {
                key: "propertyId",
                pattern: /^\d{3,10}$/,
                refusal: "An Expedia property id is 3 to 10 digits.",
                initial: "12345678",
                initialElsewhere: { prefix: "6", digits: 7 },
                identity: true,
            },
        ],
    },
    settings: [
        ...appCredentialSettings({ key: "clientId", prefix: "EQCsim_" }, { key: "clientSecret", prefix: "sim_egs_" }),
        { key: "apiKey", kind: "secret", initial: { prefix: "sim_egk_", hex: 32 } },
        { key: "signingSecret", kind: "secret", initial: { prefix: "sim_egw_", hex: 40 } },
    ],
    webhook: EXPEDIA_WEBHOOK,
    webhookTried: expediaWebhookTried,
    routes: [EXPEDIA_TOKEN_ROUTE, EXPEDIA_GRAPHQL_ROUTE],
    actions: EXPEDIA_ACTIONS,
    seed: expediaSeed,
    owns: expediaOwns,
    dress: expediaDress,
    keep: expediaKeep,
    serverError: expediaServerError,
    expiredToken: expediaExpired,
    notFound: expediaNotFound,
    expireTokens: (state) => {
        for (const token of state.tokens) token.valid = false
        return true
    },
}
