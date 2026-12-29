import { simulationInputError } from "./simulation-input.mapper"
import { isRecord } from "@modules/platform/primitives"
import type { SimulationSettingField } from "@modules/platform/simulation-vendor"

const VALUE_MAX = 2000
const URL_MAX = 2000

/** A change of the app settings, as far as its shape goes. */
export interface AppChange {
    /** The new webhook address; empty clears it, absent keeps it. */
    readonly webhookUrl?: string
    /** Setting key to value, still unchecked. */
    readonly values: object
}

/** The change a body describes; anything but `webhookUrl` and `values` is refused. */
export const appChange = (input: unknown): AppChange => {
    if (!isRecord(input) || Object.keys(input).some((key) => key !== "webhookUrl" && key !== "values"))
        throw simulationInputError('Send {"webhookUrl"?: string, "values"?: {…}}.')
    const { webhookUrl, values = {} } = input
    if (webhookUrl !== undefined && (typeof webhookUrl !== "string" || webhookUrl.length > URL_MAX))
        throw simulationInputError(`webhookUrl must be a text of at most ${URL_MAX} characters.`)
    if (!isRecord(values)) throw simulationInputError("values must be an object of texts.")
    return { values, ...(webhookUrl === undefined ? {} : { webhookUrl }) }
}

/** The given values, each checked against its field; an unknown key or a value outside its choices is refused. */
export const checkedValues = (fields: ReadonlyArray<SimulationSettingField>, values: object): Record<string, string> =>
    Object.fromEntries(
        // A request class holds every key it declares; one the body did not send is `undefined`.
        Object.entries(values)
            .filter(([, value]) => value !== undefined)
            .map(([key, value]: [string, unknown]) => {
                const field = fields.find((candidate) => candidate.key === key)
                if (!field) throw simulationInputError(`There is no setting "${key}".`)
                if (typeof value !== "string" || value.length > VALUE_MAX)
                    throw simulationInputError(
                        `The setting "${key}" must be a text of at most ${VALUE_MAX} characters.`,
                    )
                const choices = field.kind === "toggle" ? ["true", "false"] : field.choices
                if (choices && !choices.includes(value))
                    throw simulationInputError(`The setting "${key}" must be one of: ${choices.join(", ")}.`)
                return [key, value]
            }),
    )
