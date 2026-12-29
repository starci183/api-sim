import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { deleteMcpKey } from "@/modules/api"

interface MutationOptions {
    readonly arg: string
}

/** The cache key of this write. */
export const DELETE_MCP_KEY_SWR_KEY = "DELETE_MCP_KEY_SWR_KEY"

/** Revokes an access key. */
export const useDeleteMcpKeySwr = (): SWRMutationResponse<unknown, Error, string, string> =>
    useSWRMutation<unknown, Error, string, string>(DELETE_MCP_KEY_SWR_KEY, (_key: string, options: MutationOptions) =>
        deleteMcpKey(options.arg),
    )
