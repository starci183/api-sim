import type { Request, Response } from "express"
import type { McpRequest } from "@modules/domain/mcp"

/** The request as the server reads it: the id of the key that called, and only the protocol's own headers, so no key travels further. */
export const toMcpRequest = (request: Request, response: Response): McpRequest => ({
    method: request.method,
    headers: request.headers,
    body: request.body,
    keyId: request.credentialPrincipal?.subject,
    language: request.headers["accept-language"],
    response,
})
