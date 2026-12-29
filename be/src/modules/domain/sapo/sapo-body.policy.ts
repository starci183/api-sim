import { readJson } from "@modules/platform/primitives"
import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import type { SapoReader } from "./sapo.schema"

/** The JSON body of a call as the schema reads it; an empty body is an empty object, a wrong one is null. */
export const sapoBody = <T>(request: SimulationRequest, schema: SapoReader<T>): T | null =>
    schema.safeParse(readJson(request.rawBody.toString("utf8").trim() || "{}")).data ?? null
