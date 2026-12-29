/** Fixed limits of the MCP transport: stateless, one JSON answer a request, and only `POST`. */
export const MCP_TRANSPORT = {
    /** The one method the door serves; a stateless server has no stream to open and no session to end. */
    method: "POST",
    /** The protocol needs an absolute address for the request; only its path means anything. */
    url: "https://mcp.invalid/mcp",
    /** The request headers the protocol reads. */
    headers: ["accept", "content-type", "mcp-protocol-version"],
} as const
