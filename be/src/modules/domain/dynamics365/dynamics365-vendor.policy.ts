import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { DynamicsState } from "./dynamics365.contracts"
import { DYNAMICS_ACTIONS } from "./dynamics365-action.policy"
import { dynamicsNotFound, dynamicsServerError, dynamicsUnauthorized } from "./dynamics365-answer.policy"
import { DYNAMICS_DATA_ROUTES } from "./dynamics365-route.policy"
import { dynamicsDress, dynamicsSeed } from "./dynamics365-seed.policy"
import { dynamicsKeep, dynamicsOwns } from "./dynamics365-shop.policy"
import { DYNAMICS_TOKEN_ROUTE } from "./dynamics365-token.policy"
import { DYNAMICS_WEBHOOK } from "./dynamics365-webhook.policy"

/** Dynamics 365 Sales: the client credentials token, the Dataverse Web API over four tables and its webhooks. */
export const DYNAMICS365_VENDOR: SimulationVendor<DynamicsState> = {
    id: "dynamics365",
    title: "Dynamics 365",
    portOffset: 9,
    realHosts: ["login.microsoftonline.com", "crm.dynamics.com"],
    settings: [
        { key: "tenantId", kind: "text", identity: true, initial: { prefix: "", hex: 32 } },
        { key: "clientId", kind: "text", identity: true, initial: { prefix: "sim_d3_", hex: 16 } },
        { key: "clientSecret", kind: "secret", initial: { prefix: "sim_ds_", hex: 32 } },
        {
            key: "webhookAuth",
            kind: "choice",
            choices: ["WebhookKey", "HttpHeader", "HttpQueryString"],
            initial: "WebhookKey",
        },
        { key: "webhookAuthName", kind: "text", initial: "x-webhook-key" },
        { key: "webhookKey", kind: "secret", initial: { prefix: "sim_dk_", hex: 32 } },
        { key: "onCreate", kind: "toggle", initial: "true" },
        { key: "onUpdate", kind: "toggle", initial: "true" },
        { key: "onDelete", kind: "toggle", initial: "true" },
    ],
    webhook: DYNAMICS_WEBHOOK,
    account: {
        shows: ["logo"],
        fields: [
            {
                key: "organization",
                pattern: /^[a-z][a-z0-9]{2,39}$/,
                refusal: "The organization name is 3 to 40 lowercase letters and digits, the first one a letter.",
                initial: "tiemmau",
                initialElsewhere: { prefix: "org", digits: 8 },
                identity: true,
            },
        ],
    },
    routes: [DYNAMICS_TOKEN_ROUTE, ...DYNAMICS_DATA_ROUTES],
    actions: DYNAMICS_ACTIONS,
    seed: dynamicsSeed,
    owns: dynamicsOwns,
    dress: dynamicsDress,
    keep: dynamicsKeep,
    serverError: dynamicsServerError,
    expiredToken: dynamicsUnauthorized,
    notFound: dynamicsNotFound,
    expireTokens: (state) => {
        state.tokens = []
        return true
    },
}
