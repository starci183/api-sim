"use client"

import { useDeleteMcpKeySwr, useGetMcpKeysSwr, usePostMcpKeySwr } from "@/hooks/swr"
import type { CreatedMcpKey } from "@/modules/types"

/** Why a write was not accepted: the account is full, or anything else. */
export type McpKeyProblem = "limit" | "failed"

/** The server's code for an account that holds as many keys as it may. */
const LIMIT_CODE = "ACCESS_KEYS_LIMIT_REACHED"

const problemOf = (reason: Error | undefined): McpKeyProblem | null => {
    if (reason === undefined) return null
    return "code" in reason && reason.code === LIMIT_CODE ? "limit" : "failed"
}

/** The writes to the access keys; each answers `undefined` or `false` when the server refused. */
export interface McpKeyCommands {
    /** The answer holds the key text, which this hook does not keep. */
    readonly make: (name: string) => Promise<CreatedMcpKey | undefined>
    readonly revoke: (id: string) => Promise<boolean>
    readonly isMaking: boolean
    readonly makeProblem: McpKeyProblem | null
    readonly revokeProblem: McpKeyProblem | null
    readonly reset: () => void
}

/** Makes and revokes access keys, and reads the list again after either. */
export const useMcpKeyCommands = (): McpKeyCommands => {
    const list = useGetMcpKeysSwr()
    const post = usePostMcpKeySwr()
    const remove = useDeleteMcpKeySwr()
    return {
        make: async (name) => {
            const made = await post.trigger(name).then(
                (answer) => answer,
                () => undefined,
            )
            // The answer holds the secret: the write's own state lets go of it at once.
            if (made !== undefined) post.reset()
            void list.mutate()
            return made
        },
        revoke: async (id) => {
            const done = await remove.trigger(id).then(
                () => true,
                () => false,
            )
            await list.mutate()
            return done
        },
        isMaking: post.isMutating,
        makeProblem: problemOf(post.error),
        revokeProblem: problemOf(remove.error),
        reset: () => {
            post.reset()
            remove.reset()
        },
    }
}
