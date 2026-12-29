import type { SimulationVendor } from "@modules/platform/simulation"
import { bearerOf } from "./google-route.policy"
import { sameSecret } from "./google-secret.policy"
import { googleSeed } from "./google-seed.policy"
import { clientOf, revokedTokenOf } from "./google-token.policy"
import type { GoogleState } from "./google.contracts"

type Vendor = Required<SimulationVendor<GoogleState>>

const issued = ({ tokens }: GoogleState, given: string): boolean => tokens.some(({ token }) => sameSecret(given, token))

/**
 * Whose call it is: the client id opens the sign-in page and buys the tokens, and a token the shop's client was given
 * carries every other call, its own end among them.
 */
export const googleOwns: Vendor["owns"] = (request, { state, settings }) => {
    const isOwnClient = (id: string | null | undefined): boolean => sameSecret(id ?? "", settings.values.clientId ?? "")
    if (request.path === "/o/oauth2/v2/auth") return isOwnClient(request.query.get("client_id"))
    if (request.path === "/token") return isOwnClient(clientOf(request)[0])
    if (request.path !== "/revoke") return issued(state, bearerOf(request))
    const given = revokedTokenOf(request)
    return issued(state, given) || state.grants.some(({ renewalToken }) => sameSecret(given, renewalToken ?? ""))
}

/** The sample accounts at the built-in shop; anywhere else a person's calendar and Drive start empty at the first sign-in. */
export const googleOpening: Vendor["seed"] = (now, { content }) =>
    content === "sample"
        ? googleSeed(now)
        : {
              calendars: [],
              files: [],
              spreadsheets: [],
              changes: [],
              channels: [],
              signInRequests: [],
              codes: [],
              grants: [],
              tokens: [],
          }

/** Whoever allowed the app stays connected, and its watches stay open; a calendar the new data lacks is there again, empty. */
export const googleKeep: Vendor["keep"] = (old, fresh) => {
    fresh.grants = old.grants
    fresh.tokens = old.tokens
    fresh.channels = old.channels
    const emptied = old.calendars.filter(
        ({ primary, profileId }) =>
            primary &&
            old.grants.some((grant) => grant.profileId === profileId) &&
            !fresh.calendars.some((calendar) => calendar.profileId === profileId),
    )
    fresh.calendars.push(...emptied.map((calendar) => ({ ...calendar, events: [] })))
}
