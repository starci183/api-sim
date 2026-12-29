import useSWR, { type SWRResponse } from "swr"
import { getMcpKeys } from "@/modules/api"
import type { McpKey } from "@/modules/types"

/** The cache key of this read. */
export const GET_MCP_KEYS_SWR_KEY = "GET_MCP_KEYS_SWR_KEY"

const isLive = (key: McpKey, now: number): boolean =>
    key.revokedAt === null && (key.expiresAt === null || Date.parse(key.expiresAt) > now)

/** The reader's access keys that still work, the newest first; a revoked or ended key is not one of them. */
export const useGetMcpKeysSwr = (): SWRResponse<ReadonlyArray<McpKey>, Error> =>
    useSWR<ReadonlyArray<McpKey>, Error>(GET_MCP_KEYS_SWR_KEY, async () => {
        const keys = await getMcpKeys()
        const now = Date.now()
        return keys.filter((key) => isLive(key, now))
    })
