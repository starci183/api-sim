import type { SimulationProblem } from "@/modules/types"

/** What any thrown value says, as a code and a sentence; nothing for no failure. */
export const toProblem = (reason: unknown): SimulationProblem | null => {
    if (reason === undefined) return null
    if (typeof reason === "object" && reason !== null && "code" in reason && "message" in reason) {
        if (typeof reason.code === "string" && typeof reason.message === "string") {
            return { code: reason.code, message: reason.message }
        }
    }
    return { code: "unknown", message: reason instanceof Error ? reason.message : "" }
}

/** Whether a write was accepted; its failure stays in the hook that made it. */
export const isAccepted = (write: Promise<unknown>): Promise<boolean> =>
    write.then(
        () => true,
        () => false,
    )
