import type { SimulationOperators } from "./simulation.options"

/** The value of `SIM_OPERATORS` that shares one set of shops among everybody. */
const EVERYONE = "everyone"

/**
 * Reads `SIM_OPERATORS`: account ids with commas between them, or `everyone`. Ids, for an address proves nothing where
 * anybody may sign up with any; and nothing declared names nobody, so a public server is never shared by mistake.
 */
export const operatorsOf = (value = ""): SimulationOperators =>
    value.trim() === EVERYONE
        ? EVERYONE
        : value
              .split(",")
              .map((id) => id.trim())
              .filter((id) => id !== "")
