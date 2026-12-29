import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { bookingExpired, bookingFailure, bookingXmlFailure, isXmlPath } from "./booking-answer.policy"
import type { BookingStore } from "./booking-store.contracts"
import { matchesBookingSecret } from "./booking-token.policy"

type Handle = SimulationRoute<BookingStore>["handle"]

/** The bearer a call carries, or an empty text. */
export const bookingBearer = ({ headers }: SimulationRequest): string =>
    /^Bearer (.+)$/.exec(headers.authorization ?? "")?.[1] ?? ""

const refusal = (request: SimulationRequest, context: SimulationContext<BookingStore>): SimulationResponse | null => {
    const bearer = bookingBearer(request)
    const now = context.now().getTime()
    const isLiving = context.state.tokens.some(
        (token) => Date.parse(token.expiresAt) > now && matchesBookingSecret(bearer, token.jwt),
    )
    if (!isLiving) return bookingExpired()
    const { property } = request.params
    if (property === undefined || property === String(context.state.propertyId)) return null
    const message = `Access denied: Request path ${request.path} not authorized`
    return isXmlPath(request.path)
        ? bookingXmlFailure(403, message, context.now())
        : bookingFailure(403, message, context.now())
}

/** A route that answers only to a living token, and only for the property of that token. */
export const bookingRoute = (
    method: SimulationRoute<BookingStore>["method"],
    pattern: string,
    handle: Handle,
): SimulationRoute<BookingStore> => ({
    method,
    pattern,
    access: "token",
    handle: (request, context) => refusal(request, context) ?? handle(request, context),
})
