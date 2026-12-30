import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { bearerOf } from "./google-route.policy"
import { sameSecret } from "./google-secret.policy"
import { googleShopLocation } from "./google-review-seed.policy"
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
export const googleOpening: Vendor["seed"] = (now, { shop, place, content }) =>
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
              locations: [googleShopLocation(shop, place, content.reviews ?? [])],
              quotas: [],
          }

/** `84900000001` as the location shows it: `+84 900 000 001`. */
const shownPhone = (phone: string): string =>
    phone === "" ? "" : `+${phone.slice(0, 2)} ${phone.slice(2).replaceAll(/\d{3}(?=\d)/g, "$& ")}`

/** Shows the shop as it is now: the title, phone and address of its location. What follows the last comma is the city. */
export const googleDress: Vendor["dress"] = (state, shop, place) => {
    const { name = shop.name, phone = "", address = "" } = place ?? {}
    const comma = address.lastIndexOf(",")
    const shown = {
        title: name,
        phone: shownPhone(phone),
        street: (comma === -1 ? address : address.slice(0, comma)).trim(),
        city: comma === -1 ? "" : address.slice(comma + 1).trim(),
    }
    state.locations.splice(0, state.locations.length, ...state.locations.map((location) => ({ ...location, ...shown })))
}

/** The reviews, for a download. Calendars and files have no form in a world file. */
export const googleTell: Vendor["tell"] = ({ locations }) => ({
    reviews: locations.flatMap(({ reviews }) =>
        reviews.map(({ profileId, displayName, stars, comment, updated, reply }) => ({
            personId: profileId,
            name: displayName,
            stars,
            text: comment,
            at: updated,
            reply: reply && { text: reply.comment, at: reply.updated },
        })),
    ),
})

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
