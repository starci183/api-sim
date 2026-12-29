/** An app connected to the KiotViet vendor on the simulation harness. Builders only: nothing here asserts. */
import { isRecord } from "@modules/platform/primitives"
import type { SimulationHarness } from "./simulation-harness.builder"

/** The JSON a webhook or a text holds, or what stopped the read. */
export const parsedBody = (text: string | undefined): unknown => {
    try {
        const value: unknown = JSON.parse(text ?? "")
        return value
    } catch (error) {
        return error
    }
}

/** One member of an answer. */
export const member = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** The form of the token call with this store's keys. */
export const tokenForm = (sim: SimulationHarness): Record<string, string> => ({
    scopes: "PublicApi.Access",
    grant_type: "client_credentials",
    client_id: sim.settings.values.clientId ?? "",
    client_secret: sim.settings.values.clientSecret ?? "",
})

/** The headers of an app that holds a token of this store. */
export const connectedHeaders = async (sim: SimulationHarness): Promise<Record<string, string>> => {
    const answer = await sim.call("POST", "/connect/token", { form: tokenForm(sim) })
    return {
        retailer: String(member(member(sim.state, "front"), "retailer")),
        authorization: `Bearer ${String(member(answer.json, "access_token"))}`,
    }
}

/** The Base64 secret a spec registers its webhooks with. */
export const SECRET_TEXT: string = Buffer.from("a-made-up-secret").toString("base64")

/** Registers the harness's receiver for these types. */
export const register = async (
    sim: SimulationHarness,
    headers: Record<string, string>,
    ...types: ReadonlyArray<string>
): Promise<void> => {
    await Promise.all(
        types.map((type) =>
            sim.call("POST", "/webhooks", {
                headers,
                json: { Webhook: { Type: type, Url: sim.webhookUrl, IsActive: true, Secret: SECRET_TEXT } },
            }),
        ),
    )
}
