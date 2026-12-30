import { SAMPLE_SHOP_COPY, type SimulationVendor } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { GOOGLE_ACTIONS } from "./google-action.policy"
import { googleNotFound, googleServerError, googleStatus, googleUnauthorized } from "./google-answer.policy"
import { GOOGLE_AUTHORIZE_ROUTE } from "./google-authorize.policy"
import { businessUnauthorized, isBusinessPath } from "./google-business.policy"
import { GOOGLE_CALENDAR_ROUTES } from "./google-calendar.policy"
import { GOOGLE_CHANGES_ROUTES } from "./google-changes.policy"
import { GOOGLE_DRIVE_ROUTES } from "./google-drive.policy"
import { GOOGLE_FREEBUSY_ROUTE } from "./google-freebusy.policy"
import { GOOGLE_IDENTITY_ROUTES } from "./google-identity.policy"
import { GOOGLE_LOCATION_ROUTES } from "./google-location.policy"
import { GOOGLE_REVIEW_ROUTES } from "./google-review-route.policy"
import { GOOGLE_SHEETS_ROUTES } from "./google-sheets.policy"
import { googleDress, googleKeep, googleOpening, googleOwns, googleTell } from "./google-shop.policy"
import { GOOGLE_TOKEN_ROUTES } from "./google-token.policy"
import { GOOGLE_WEBHOOK } from "./google-webhook.policy"
import { GOOGLE_BUSINESS_HOSTS } from "./google.templates"

/** Google: sign-in, Calendar, Drive, Sheets, the watch notices, and the reviews of a business. */
export const GOOGLE_VENDOR: SimulationVendor<GoogleState> = {
    id: "google",
    title: "Google",
    portOffset: 2,
    realHosts: [
        "accounts.google.com",
        "oauth2.googleapis.com",
        "openidconnect.googleapis.com",
        "www.googleapis.com",
        "sheets.googleapis.com",
        ...Object.values(GOOGLE_BUSINESS_HOSTS),
    ],
    settings: [
        { key: "clientId", kind: "text", identity: true, initial: { prefix: "sim_gc_", hex: 16 } },
        { key: "clientSecret", kind: "secret", initial: { prefix: "sim_gs_", hex: 32 } },
    ],
    webhook: GOOGLE_WEBHOOK,
    account: {
        shows: ["logo", "cover", "kind", "description", "phone", "address"],
        fields: [],
        sample: { kind: SAMPLE_SHOP_COPY.kind, phone: "84900000001", address: SAMPLE_SHOP_COPY.address },
    },
    routes: [
        GOOGLE_AUTHORIZE_ROUTE,
        ...GOOGLE_TOKEN_ROUTES,
        ...GOOGLE_IDENTITY_ROUTES,
        ...GOOGLE_CALENDAR_ROUTES,
        GOOGLE_FREEBUSY_ROUTE,
        ...GOOGLE_DRIVE_ROUTES,
        ...GOOGLE_CHANGES_ROUTES,
        ...GOOGLE_SHEETS_ROUTES,
        ...GOOGLE_LOCATION_ROUTES,
        ...GOOGLE_REVIEW_ROUTES,
    ],
    actions: GOOGLE_ACTIONS,
    seed: googleOpening,
    owns: googleOwns,
    keep: googleKeep,
    dress: googleDress,
    tell: googleTell,
    serverError: ({ path }) => (isBusinessPath(path) ? googleStatus(500, "Internal error") : googleServerError()),
    expiredToken: ({ path }) => (isBusinessPath(path) ? businessUnauthorized() : googleUnauthorized()),
    notFound: googleNotFound,
    expireTokens: (state) => {
        for (const token of state.tokens) token.valid = false
        return true
    },
}
