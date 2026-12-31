import type {
    ConsentAnswer,
    ConsentChoice,
    ConsentVendorId,
    SimulationLogEntry,
    SimulationProblem,
} from "@/modules/types"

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

/**
 * The answer one vendor accepts. A refusal is the request and `allow: false` at every vendor. Zalo grants its Official
 * Account, not a person, and takes nothing more; only Facebook takes the Pages that were ticked.
 */
export const consentAnswer = (vendor: ConsentVendorId, choice: ConsentChoice): ConsentAnswer => {
    const answer = { requestId: choice.requestId, allow: choice.allow }
    if (!choice.allow || vendor === "zalo") return answer
    // Haravan and Sapo grant their shop, not a person
    if (vendor === "haravan" || vendor === "sapo") return { ...answer, scopes: choice.scopes }
    const person = { ...answer, profileId: choice.profileId, scopes: choice.scopes }
    return vendor === "meta" ? { ...person, pageIds: choice.pageIds } : person
}

/** The name of the app that asks: the host it wants the answer on, or the whole address when it has none. */
export const appNameOf = (redirectUri: string): string =>
    URL.canParse(redirectUri) ? new URL(redirectUri).host || redirectUri : redirectUri

/** True for an address the browser may be sent to: the back end gives only web addresses. */
export const isWebAddress = (address: string): boolean =>
    URL.canParse(address) && ["http:", "https:"].includes(new URL(address).protocol)

/** The choice that leaves an optional field of an action out. */
export const NOTHING_CHOSEN = "none"

/** An answer the simulator showed because no app is connected. */
export const isSample = (entry: SimulationLogEntry): boolean =>
    entry.kind === "control" && entry.target.includes(`/${entry.vendor}/sample-`)
