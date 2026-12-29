/** What the specs of the Agoda simulator share: the addresses of the sample shop, reading an answer and signing in. */
import { isRecord } from "@modules/platform/primitives"
import type { SimulationHarness } from "./simulation-harness.builder"

/** The threads of the sample property. */
export const AGODA_THREADS = "/api/v1/messaging/properties/5550001/conversations"

/** The thread of the sample booking. */
export const AGODA_THREAD: string = `${AGODA_THREADS}/700100200`

/** One member of an answer. */
export const memberOf = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** Asks for a token with the client of the shop; a given member replaces its own. */
export const askAgodaToken = (
    sim: SimulationHarness,
    form: Readonly<Record<string, string>> = {},
): ReturnType<SimulationHarness["call"]> =>
    sim.call("POST", "/token-based-authentication/v2/exchange", {
        form: {
            grant_type: "client_credentials",
            client_id: sim.settings.values.clientId ?? "",
            client_secret: sim.settings.values.clientSecret ?? "",
            ...form,
        },
    })

/** The header of a signed-in app of the shop. */
export const agodaSignIn = async (sim: SimulationHarness): Promise<Record<string, string>> => {
    const answer = await askAgodaToken(sim)
    return { authorization: `Bearer ${String(memberOf(answer.json, "access_token"))}` }
}
