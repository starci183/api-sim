"use client"

import { useState } from "react"
import type { McpKey } from "@/modules/types"
import type { McpKeyCommands, McpKeyProblem } from "./useMcpKeyCommands"

/** The question before a key is revoked. */
export interface McpRevoke {
    readonly revoking: McpKey | undefined
    readonly revokeProblem: McpKeyProblem | null
    readonly askRevoke: (key: McpKey) => void
    readonly revoke: () => Promise<boolean>
    readonly keep: () => void
}

/** Asks before a key is revoked; the question stays while the server refuses. */
export const useMcpRevoke = (commands: McpKeyCommands): McpRevoke => {
    const [revoking, setRevoking] = useState<McpKey | undefined>(undefined)
    return {
        revoking,
        revokeProblem: commands.revokeProblem,
        askRevoke: (key) => {
            commands.reset()
            setRevoking(key)
        },
        revoke: async () => {
            const done = revoking !== undefined && (await commands.revoke(revoking.id))
            if (done) setRevoking(undefined)
            return done
        },
        keep: () => setRevoking(undefined),
    }
}
