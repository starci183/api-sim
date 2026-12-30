import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import { bookingBearer } from "./booking-auth.policy"
import { bookingCredentials, matchesBookingSecret } from "./booking-token.policy"

type Vendor = Required<SimulationVendor<BookingStore>>

/** Whose call it is: the client id buys the tokens, and a token carries every other call. */
export const bookingOwns: Vendor["owns"] = (request, { state, settings }) => {
    if (request.path === "/token-based-authentication/exchange")
        return matchesBookingSecret(bookingCredentials(request).clientId, settings.values.clientId ?? "")
    const bearer = bookingBearer(request)
    return state.tokens.some(({ jwt }) => matchesBookingSecret(bearer, jwt))
}

/** The connected app keeps its tokens. */
export const bookingKeep: Vendor["keep"] = (old, fresh) => {
    fresh.tokens = old.tokens
}
