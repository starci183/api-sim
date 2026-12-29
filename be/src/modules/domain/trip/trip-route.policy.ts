import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { tripUnauthorized } from "./trip-answer.policy"
import { tripAuthorization, tripSame } from "./trip-auth.policy"
import type { TripState } from "./trip.contracts"

/** The work of one call whose headers are right. */
export type TripWork = (request: SimulationRequest, context: SimulationContext<TripState>) => SimulationResponse

const isPartner = (request: SimulationRequest, context: SimulationContext<TripState>): boolean => {
    const { partnerCode = "", accountName = "", accountPassword = "" } = context.settings.values
    return (
        tripSame(request.headers.code ?? "", partnerCode) &&
        tripSame(request.headers.authorization ?? "", tripAuthorization(accountName, accountPassword))
    )
}

/** A `POST` of the partner API: `Code` and `Authorization` go on every request. */
export const tripRoute = (pattern: string, work: TripWork): SimulationRoute<TripState> => ({
    method: "POST",
    pattern,
    access: "token",
    handle: (request, context) => (isPartner(request, context) ? work(request, context) : tripUnauthorized(request)),
})
