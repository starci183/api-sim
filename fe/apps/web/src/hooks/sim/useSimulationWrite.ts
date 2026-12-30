"use client"

import { useTranslations } from "next-intl"
import { useRef } from "react"
import { NO_ANSWER, type VendorId } from "@/modules/config"
import { useGraphQLWithToast } from "@/modules/toast"
import { toProblem } from "./sim.shared"

/** One write: what it does, and what is said when it did or did not work. */
export interface SimulationWrite<Answer> {
    readonly run: () => Promise<Answer>
    /**
     * The vendor written to: its refusals are said in the reader's words where the messages name the code. Null for a write
     * to the tool itself, which no vendor refuses.
     */
    readonly vendor: VendorId | null
    /** What did not happen. */
    readonly failed: string
    /** What was done; left out when the page shows it. */
    readonly done?: string
}

/**
 * Runs writes to the simulator one at a time and says how they ended. A second press while one is on its way does
 * nothing: the lock is set before the page is drawn again, which a disabled button is not.
 * A write whose answer was lost may have been carried out, so it is not said to have failed.
 */
export const useSimulationWrite = (): (<Answer>(write: SimulationWrite<Answer>) => Promise<Answer | undefined>) => {
    const t = useTranslations("app.toast")
    const words = useTranslations("workbench.desk")
    const withToast = useGraphQLWithToast()
    const isRunning = useRef(false)
    return async <Answer>(write: SimulationWrite<Answer>): Promise<Answer | undefined> => {
        if (isRunning.current) return undefined
        isRunning.current = true
        try {
            const response = await withToast<Answer>(
                () =>
                    write.run().then(
                        (data) => ({ success: true as const, data }),
                        (error: unknown) => {
                            const problem = toProblem(error)
                            const code = problem?.code ?? "unknown"
                            const kind = code === NO_ANSWER ? "unavailable" : code
                            const key = `${write.vendor}.refusals.${code}`
                            const isOurs = write.vendor !== null && words.has(key)
                            const message = isOurs ? words(key) : (problem?.message ?? "")
                            return { success: false as const, error: code, kind, message }
                        },
                    ),
                {
                    showSuccessToast: write.done !== undefined,
                    errorMessage: write.failed,
                    unanswered: { title: t("unansweredTitle"), description: t("unansweredDescription") },
                    ...(write.done === undefined ? {} : { successMessage: write.done }),
                },
            )
            return response.success ? response.data : undefined
        } finally {
            isRunning.current = false
        }
    }
}
