import { apiUrl } from "@/modules/config"
import { callSimulation } from "../sim/client"
import type { CreatedMcpKey, McpKey } from "@/modules/types"
import { createdMcpKey, mcpKeyPage, mcpKeyRevoked } from "./schemas"

const keysUrl = (): string => `${apiUrl()}/mcp-keys`

/** `GET /mcp-keys`, every page: revoked keys stay in the list, so one page may not hold all that still work. */
export const getMcpKeys = async (cursor?: string): Promise<ReadonlyArray<McpKey>> => {
    const query = cursor === undefined ? "" : `?cursor=${encodeURIComponent(cursor)}`
    const page = await callSimulation({ method: "GET", path: `${keysUrl()}${query}`, answer: mcpKeyPage })
    if (page.nextCursor === null) return page.items
    return [...page.items, ...(await getMcpKeys(page.nextCursor))]
}

/** `POST /mcp-keys`: the answer is the only one that ever holds the key text. */
export const postMcpKey = (name: string): Promise<CreatedMcpKey> =>
    callSimulation({ method: "POST", path: keysUrl(), body: { name }, answer: createdMcpKey })

/** `DELETE /mcp-keys/:id`. */
export const deleteMcpKey = (id: string): Promise<unknown> =>
    callSimulation({ method: "DELETE", path: `${keysUrl()}/${encodeURIComponent(id)}`, answer: mcpKeyRevoked })
