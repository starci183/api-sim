/** The calls the Booking.com specs share. */
import type {
    HarnessAnswer,
    HarnessRequest,
    SimulationHarness,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { isRecord } from "@modules/platform/primitives"

/** One member of an answer or of the data. */
export const memberOf = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found.at(Number(name))
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** A token call with the shop's own id and secret. */
export const tokenCall = (sim: SimulationHarness, secret?: string): Promise<HarnessAnswer> =>
    sim.call("POST", "/token-based-authentication/exchange", {
        json: { client_id: sim.settings.values.clientId, client_secret: secret ?? sim.settings.values.clientSecret },
    })

/** A token of the shop, given as the call gives it. */
export const tokenOf = async (sim: SimulationHarness): Promise<string> =>
    String(memberOf((await tokenCall(sim)).json, "jwt"))

/** A call of the app, its token added. */
export type AppCall = (method: "GET" | "POST" | "PUT", path: string, init?: HarnessRequest) => Promise<HarnessAnswer>

/** Calls with a fresh token. */
export const asApp = async (sim: SimulationHarness): Promise<AppCall> => {
    const authorization = `Bearer ${await tokenOf(sim)}`
    return (method, path, init = {}) => sim.call(method, path, { ...init, headers: { authorization, ...init.headers } })
}

/** The property id of the shop. */
export const propertyOf = (sim: SimulationHarness): number => Number(memberOf(sim.state, "propertyId"))
