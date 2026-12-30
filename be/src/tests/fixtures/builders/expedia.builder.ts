/** What the specs of the Expedia simulator share: a token, a GraphQL call and reading an answer. */
import { isRecord } from "@modules/platform/primitives"
import type { SimulationHarness } from "./simulation-harness.builder"

/** The path of the GraphQL API. */
export const EXPEDIA_GRAPHQL = "/supply/lodging/graphql"

/** The first reservation of the sample property. */
export const EXPEDIA_RESERVATION = "2187114000"

/** One member of an answer. */
export const memberOf = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** The text at one place of an answer; empty when there is none. */
export const textOf = (value: unknown, ...names: ReadonlyArray<string | number>): string => {
    const found = memberOf(value, ...names)
    return typeof found === "string" ? found : ""
}

/** The `Authorization` header of the shop's API key and secret. */
export const expediaBasic = (sim: SimulationHarness): string => {
    const { clientId = "", clientSecret = "" } = sim.settings.values
    const pair = Buffer.from(`${clientId}:${clientSecret}`).toString("base64")
    return `Basic ${pair}`
}

/** Asks for a token and answers with the headers of a call that carries it. */
export const expediaBearer = async (sim: SimulationHarness): Promise<Record<string, string>> => {
    const answer = await sim.call("POST", "/identity/oauth2/v3/token", {
        headers: { authorization: expediaBasic(sim) },
        form: { grant_type: "client_credentials" },
    })
    return { authorization: `Bearer ${textOf(answer.json, "access_token")}` }
}

/** One GraphQL call with a fresh token. */
export const askExpedia = async (
    sim: SimulationHarness,
    query: string,
    variables: Readonly<Record<string, unknown>> = {},
): ReturnType<SimulationHarness["call"]> => {
    const headers = await expediaBearer(sim)
    return sim.call("POST", EXPEDIA_GRAPHQL, { headers, json: { query, variables } })
}
