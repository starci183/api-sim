import type { Request, Response } from "express"
import type { McpRequest } from "@modules/domain/mcp"

/** The access key as a caller; without one it is a key that made nothing, never somebody who may do all. */
const callerOf = ({ credentialPrincipal: key }: Request): McpRequest["caller"] => ({
    id: key?.workspaceId ?? "",
    accessKeyId: key?.subject ?? "",
})

/** The request as the server reads it: the key that called with the person it is of, and only the protocol's own headers, so no key travels further. */
export const toMcpRequest = (request: Request, response: Response): McpRequest => ({
    method: request.method,
    headers: request.headers,
    body: request.body,
    caller: callerOf(request),
    language: request.headers["accept-language"],
    response,
})
