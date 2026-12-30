import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { TRIP_ACTIONS } from "./trip-action.policy"
import { tripNotFound, tripServerError, tripUnauthorized } from "./trip-answer.policy"
import { tripSame } from "./trip-auth.policy"
import { TRIP_MESSAGE_ROUTES } from "./trip-message.policy"
import { TRIP_ORDER_ROUTES } from "./trip-order.policy"
import { tripGuestSecrets } from "./trip-guest.policy"
import { tripHeard } from "./trip-outcome.policy"
import { tripDress, tripSeed, TRIP_ACCOUNT } from "./trip-seed.policy"
import { TRIP_WEBHOOK } from "./trip-webhook.policy"
import type { TripState } from "./trip.contracts"

const address = { kind: "text", initial: "" } as const

/** Trip.com hotel connectivity, the JSON API 2.1: the chat, the order reports, and the calls it makes to the hotel's app. */
export const TRIP_VENDOR: SimulationVendor<TripState> = {
    id: "trip",
    title: "Trip.com",
    portOffset: 13,
    realHosts: ["receive-vendor-hotel.ctrip.com", "gateway.fat.ctripqa.com"],
    settings: [
        {
            key: "partnerCode",
            kind: "text",
            identity: true,
            initial: "880100",
            initialElsewhere: { prefix: "88", digits: 4 },
        },
        { key: "accountName", kind: "text", initial: "sim_partner" },
        { key: "accountPassword", kind: "secret", initial: { prefix: "sim_tp_", hex: 32 } },
        { key: "callbackAuth", kind: "choice", choices: ["code", "basic", "none"], initial: "code" },
        { key: "appUsername", kind: "text", initial: "sim_app_user" },
        { key: "appPassword", kind: "secret", initial: { prefix: "sim_ta_", hex: 32 } },
        { key: "bookingUrl", ...address },
        { key: "modifyUrl", ...address },
        { key: "cancelUrl", ...address },
        { key: "messageUrl", ...address },
    ],
    webhook: TRIP_WEBHOOK,
    routes: [...TRIP_MESSAGE_ROUTES, ...TRIP_ORDER_ROUTES],
    actions: TRIP_ACTIONS,
    seed: tripSeed,
    account: TRIP_ACCOUNT,
    owns: ({ headers }, { settings }) => tripSame(headers.code ?? "", settings.values.partnerCode ?? ""),
    dress: tripDress,
    secretsIn: tripGuestSecrets,
    webhookTried: tripHeard,
    serverError: tripServerError,
    expiredToken: tripUnauthorized,
    notFound: tripNotFound,
    // there is no token to renew: while the mode lasts every call is refused
    expireTokens: () => false,
}
