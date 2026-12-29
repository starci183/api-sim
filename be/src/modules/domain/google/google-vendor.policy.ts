import type { SimulationVendor } from "@modules/platform/simulation"
import type { GoogleState } from "./google.contracts"
import { GOOGLE_ACTIONS } from "./google-action.policy"
import { googleNotFound, googleServerError, googleUnauthorized } from "./google-answer.policy"
import { GOOGLE_AUTHORIZE_ROUTE } from "./google-authorize.policy"
import { GOOGLE_CALENDAR_ROUTES } from "./google-calendar.policy"
import { GOOGLE_CHANGES_ROUTES } from "./google-changes.policy"
import { GOOGLE_DRIVE_ROUTES } from "./google-drive.policy"
import { GOOGLE_FREEBUSY_ROUTE } from "./google-freebusy.policy"
import { GOOGLE_IDENTITY_ROUTES } from "./google-identity.policy"
import { GOOGLE_SHEETS_ROUTES } from "./google-sheets.policy"
import { googleKeep, googleOpening, googleOwns } from "./google-shop.policy"
import { GOOGLE_TOKEN_ROUTES } from "./google-token.policy"
import { GOOGLE_WEBHOOK } from "./google-webhook.policy"

/** Google: sign-in, Calendar, Drive, Sheets and the watch notices. */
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
    ],
    settings: [
        { key: "clientId", kind: "text", identity: true, initial: { prefix: "sim_gc_", hex: 16 } },
        { key: "clientSecret", kind: "secret", initial: { prefix: "sim_gs_", hex: 32 } },
    ],
    webhook: GOOGLE_WEBHOOK,
    routes: [
        GOOGLE_AUTHORIZE_ROUTE,
        ...GOOGLE_TOKEN_ROUTES,
        ...GOOGLE_IDENTITY_ROUTES,
        ...GOOGLE_CALENDAR_ROUTES,
        GOOGLE_FREEBUSY_ROUTE,
        ...GOOGLE_DRIVE_ROUTES,
        ...GOOGLE_CHANGES_ROUTES,
        ...GOOGLE_SHEETS_ROUTES,
    ],
    actions: GOOGLE_ACTIONS,
    seed: googleOpening,
    owns: googleOwns,
    keep: googleKeep,
    serverError: googleServerError,
    expiredToken: googleUnauthorized,
    notFound: googleNotFound,
    expireTokens: (state) => {
        for (const token of state.tokens) token.valid = false
        return true
    },
}
