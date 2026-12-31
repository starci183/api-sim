import { DomainError, type ErrorKind } from "@modules/platform/errors"

/** Codes of the MCP server. */
export enum McpErrorCode {
    /** An access key asked for a tool that reads or changes what everybody shares. */
    Forbidden = "MCP_FORBIDDEN",
}

/** How each MCP code travels. */
export const MCP_ERROR_KINDS: Record<McpErrorCode, ErrorKind> = {
    [McpErrorCode.Forbidden]: "forbidden",
}

/** The one error class of the MCP server. */
export class McpError extends DomainError<McpErrorCode> {}
