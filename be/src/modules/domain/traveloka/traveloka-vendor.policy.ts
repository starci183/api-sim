import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { TRAVELOKA_ACTIONS } from "./traveloka-action.policy"
import { travelokaNotFound, travelokaServerError, travelokaUnauthorized } from "./traveloka-answer.policy"
import { TRAVELOKA_ARI_ROUTES } from "./traveloka-ari.policy"
import { basicOf, travelokaSame } from "./traveloka-auth.policy"
import { travelokaHeard } from "./traveloka-outcome.policy"
import { travelokaDress, travelokaSeed, TRAVELOKA_ACCOUNT } from "./traveloka-seed.policy"
import { TRAVELOKA_WEBHOOK } from "./traveloka-webhook.policy"
import type { TravelokaState } from "./traveloka.contracts"

/** Traveloka accommodation connectivity: the OpenTravel XML services and the booking messages it sends the hotel's app. */
export const TRAVELOKA_VENDOR: SimulationVendor<TravelokaState> = {
    id: "traveloka",
    title: "Traveloka",
    portOffset: 14,
    realHosts: ["api.connect.traveloka.com", "api.connect.staging-traveloka.com"],
    settings: [
        {
            key: "username",
            kind: "text",
            identity: true,
            initial: "sim_channel_manager",
            initialElsewhere: { prefix: "sim_channel_", digits: 6 },
        },
        { key: "password", kind: "secret", initial: { prefix: "sim_tvl_", hex: 32 } },
        { key: "providerId", kind: "text", initial: "simprovider" },
        { key: "appUsername", kind: "text", initial: "" },
        { key: "appPassword", kind: "secret", initial: "" },
        { key: "availabilityUrl", kind: "text", initial: "" },
    ],
    webhook: TRAVELOKA_WEBHOOK,
    routes: TRAVELOKA_ARI_ROUTES,
    actions: TRAVELOKA_ACTIONS,
    seed: travelokaSeed,
    account: TRAVELOKA_ACCOUNT,
    owns: ({ headers }, { settings }) =>
        travelokaSame(basicOf(headers.authorization ?? "").username, settings.values.username ?? ""),
    dress: travelokaDress,
    webhookTried: travelokaHeard,
    serverError: travelokaServerError,
    expiredToken: travelokaUnauthorized,
    notFound: travelokaNotFound,
    // there is no token to renew: while the mode lasts every call is refused
    expireTokens: () => false,
}
