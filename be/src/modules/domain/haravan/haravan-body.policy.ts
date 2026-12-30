import { readJson } from "@modules/platform/primitives"
import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import type { HaravanReader } from "./haravan.schema"

/** The JSON body of a call as the schema reads it; an empty body is an empty object, a wrong one is null. */
export const haravanBody = <T>(request: SimulationRequest, schema: HaravanReader<T>): T | null =>
    schema.safeParse(readJson(request.rawBody.toString("utf8").trim() || "{}")).data ?? null
