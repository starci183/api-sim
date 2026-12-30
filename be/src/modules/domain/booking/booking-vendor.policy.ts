import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { appCredentialSettings } from "@modules/platform/simulation"
import type { BookingStore } from "./booking-store.contracts"
import { BOOKING_ACTIONS } from "./booking-action.policy"
import { BOOKING_ACK_ROUTES } from "./booking-ack.policy"
import { bookingExpired, bookingNotFound, bookingServerError } from "./booking-answer.policy"
import { BOOKING_BXML_ROUTE } from "./booking-bxml.policy"
import { BOOKING_CONVERSATION_ROUTES } from "./booking-conversation.policy"
import { bookingTried } from "./booking-event.policy"
import { BOOKING_QUEUE_ROUTES } from "./booking-queue.policy"
import { BOOKING_PULL_ROUTES } from "./booking-reservation.policy"
import { BOOKING_REVIEW_ROUTES } from "./booking-review.policy"
import { bookingDress, bookingSeed } from "./booking-seed.policy"
import { bookingKeep, bookingOwns } from "./booking-shop.policy"
import { BOOKING_TOKEN_ROUTES, bookingSecretsIn } from "./booking-token.policy"
import { BOOKING_WEBHOOK } from "./booking-webhook.policy"

/** Booking.com Connectivity: the token, guest messages, reviews, reservations with their acknowledgement, notifications. */
export const BOOKING_VENDOR: SimulationVendor<BookingStore> = {
    id: "booking",
    title: "Booking.com",
    portOffset: 11,
    realHosts: ["connectivity-authentication.booking.com", "supply-xml.booking.com", "secure-supply-xml.booking.com"],
    account: {
        shows: ["logo"],
        fields: [
            {
                key: "propertyId",
                pattern: /^\d{5,10}$/,
                refusal: "The property id is 5 to 10 digits.",
                initial: "1656980",
                initialElsewhere: { prefix: "2", digits: 6 },
                identity: true,
            },
        ],
    },
    settings: [
        ...appCredentialSettings({ key: "clientId", prefix: "sim_bk_" }, { key: "clientSecret", prefix: "sim_bks_" }),
        { key: "notificationAuth", kind: "choice", choices: ["oauth", "basic"], initial: "oauth" },
        { key: "tokenUrl", kind: "text", initial: "" },
        { key: "notificationClientId", kind: "text", initial: { prefix: "sim_bkn_", hex: 16 } },
        { key: "notificationClientSecret", kind: "secret", initial: { prefix: "sim_bkh_", hex: 32 } },
        { key: "strictAck", kind: "toggle", initial: "false" },
    ],
    webhook: BOOKING_WEBHOOK,
    routes: [
        ...BOOKING_TOKEN_ROUTES,
        ...BOOKING_CONVERSATION_ROUTES,
        ...BOOKING_QUEUE_ROUTES,
        ...BOOKING_REVIEW_ROUTES,
        ...BOOKING_PULL_ROUTES,
        ...BOOKING_ACK_ROUTES,
        BOOKING_BXML_ROUTE,
    ],
    actions: BOOKING_ACTIONS,
    seed: bookingSeed,
    owns: bookingOwns,
    dress: bookingDress,
    keep: bookingKeep,
    serverError: bookingServerError,
    expiredToken: bookingExpired,
    notFound: bookingNotFound,
    expireTokens: (state) => {
        state.tokens = []
        return true
    },
    webhookTried: bookingTried,
    secretsIn: bookingSecretsIn,
}
