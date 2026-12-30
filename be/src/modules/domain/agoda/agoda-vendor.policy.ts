import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { appCredentialSettings } from "@modules/platform/simulation"
import type { AgodaState } from "./agoda.contracts"
import { AGODA_ACTIONS } from "./agoda-action.policy"
import { agodaExpired, agodaNotFound, agodaServerError } from "./agoda-answer.policy"
import { AGODA_MESSAGE_ROUTES } from "./agoda-message.policy"
import { AGODA_RETRIEVAL_ROUTE } from "./agoda-retrieval.policy"
import { agodaDress, agodaSeed } from "./agoda-seed.policy"
import { agodaKeep, agodaOwns } from "./agoda-shop.policy"
import { AGODA_TOKEN_ROUTE } from "./agoda-token.policy"
import { AGODA_WEBHOOK, agodaWebhookTried } from "./agoda-webhook.policy"

/** Agoda: the supply APIs of one property, its guest messages and their pushes. */
export const AGODA_VENDOR: SimulationVendor<AgodaState> = {
    id: "agoda",
    title: "Agoda",
    portOffset: 12,
    realHosts: ["supply.agoda.com"],
    account: {
        shows: ["logo", "address"],
        fields: [
            {
                key: "propertyId",
                pattern: /^\d{4,10}$/,
                refusal: "An Agoda property id is 4 to 10 digits.",
                initial: "5550001",
                initialElsewhere: { prefix: "1", digits: 6 },
                identity: true,
            },
        ],
    },
    settings: [
        ...appCredentialSettings({ key: "clientId", prefix: "sim_ag_" }, { key: "clientSecret", prefix: "sim_ags_" }),
        { key: "hookTokenUrl", kind: "text", initial: "" },
        { key: "hookClientId", kind: "text", initial: "" },
        { key: "hookClientSecret", kind: "secret", initial: "" },
        { key: "bookingHintUrl", kind: "text", initial: "" },
    ],
    webhook: AGODA_WEBHOOK,
    webhookTried: agodaWebhookTried,
    routes: [AGODA_TOKEN_ROUTE, ...AGODA_MESSAGE_ROUTES, AGODA_RETRIEVAL_ROUTE],
    actions: AGODA_ACTIONS,
    seed: agodaSeed,
    owns: agodaOwns,
    dress: agodaDress,
    keep: agodaKeep,
    serverError: agodaServerError,
    expiredToken: agodaExpired,
    notFound: agodaNotFound,
    expireTokens: (state) => {
        for (const token of state.tokens) token.valid = false
        return true
    },
}
