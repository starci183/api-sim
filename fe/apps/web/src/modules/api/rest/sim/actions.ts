import { z } from "zod"
import type { SimulationAction, SimulationActionBody, SimulationActionOutcome } from "@/modules/types"
import { callSimulation } from "./client"
import { connectionQuery, type SimulationConnection } from "./operations"

/** The door the paths of the list start with; the client adds it itself. */
const DOOR = "/_sim"

const record = z.record(z.string(), z.unknown())

const actions: z.ZodType<Array<SimulationAction>> = z.array(
    z.object({ id: z.string(), vendor: z.string(), path: z.string(), input: record, example: record }),
)

const outcome: z.ZodType<SimulationActionOutcome> = z.object({
    deliveryIds: z.array(z.string()),
    result: z.unknown().optional(),
})

/** `GET /_sim/actions`: everything a person can do at every vendor, with the schema of its input. */
export const getActions = (): Promise<ReadonlyArray<SimulationAction>> =>
    callSimulation({ method: "GET", path: "/actions", answer: actions })

/** Runs one action at its own path. */
export const postAction = (
    path: string,
    body: SimulationActionBody,
    connection?: SimulationConnection,
): Promise<SimulationActionOutcome> => {
    const relative = path.startsWith(`${DOOR}/`) ? path.slice(DOOR.length) : path
    return callSimulation({
        method: "POST",
        path: relative + connectionQuery(connection),
        body,
        answer: outcome,
    })
}
