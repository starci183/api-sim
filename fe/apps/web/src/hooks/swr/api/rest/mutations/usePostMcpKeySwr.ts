import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postMcpKey } from "@/modules/api"
import type { CreatedMcpKey } from "@/modules/types"

interface MutationOptions {
    readonly arg: string
}

/** The cache key of this write. */
export const POST_MCP_KEY_SWR_KEY = "POST_MCP_KEY_SWR_KEY"

/** Makes an access key. Its answer holds the secret, so it is never written into the cache. */
export const usePostMcpKeySwr = (): SWRMutationResponse<CreatedMcpKey, Error, string, string> =>
    useSWRMutation<CreatedMcpKey, Error, string, string>(
        POST_MCP_KEY_SWR_KEY,
        (_key: string, options: MutationOptions) => postMcpKey(options.arg),
        { populateCache: false, revalidate: false },
    )
