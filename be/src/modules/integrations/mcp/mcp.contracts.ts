import type { AnySchema } from "@modelcontextprotocol/sdk/server/zod-compat.js"

/** What a tool does to the world, as the protocol's annotations say it. */
export interface McpToolAnnotations {
    /** It changes nothing. */
    readonly readOnlyHint: boolean
    /** It may throw data away. */
    readonly destructiveHint: boolean
    /** A second call with the same input changes nothing more. */
    readonly idempotentHint: boolean
    /** It may reach outside the server, as a webhook does. */
    readonly openWorldHint: boolean
}

/** What a tool answers: a text for the model, marked when it is a refusal. */
export interface McpToolOutcome {
    /** The answer as text. */
    readonly text: string
    /** True for a refusal. */
    readonly isError: boolean
}

/** One tool of the server. */
export interface McpTool {
    /** The name a client calls. */
    readonly name: string
    /** A short name for people. */
    readonly title: string
    /** What the model reads to choose it. */
    readonly description: string
    /** The input, every field described. */
    readonly inputSchema: AnySchema
    /** What it does to the world. */
    readonly annotations: McpToolAnnotations
    /** Runs it with an input the schema accepted. */
    run(input: unknown): Promise<McpToolOutcome>
}

/** The server a request is answered by. */
export interface McpServerDefinition {
    /** The server name. */
    readonly name: string
    /** Its version. */
    readonly version: string
    /** What the model is told about the whole server. */
    readonly instructions: string
    /** Its tools. */
    readonly tools: ReadonlyArray<McpTool>
}

/** Where the answer is written; the response of the HTTP server fits it. */
export interface McpResponseSink {
    /** Sets the status. */
    status(code: number): unknown
    /** Sets one header. */
    setHeader(name: string, value: string): unknown
    /** Writes the body and ends the response. */
    send(body: string): unknown
}

/** One HTTP request to the MCP door. */
export interface McpCall {
    /** The HTTP method. */
    readonly method: string
    /** The request headers, lower-case names; only those the protocol reads are passed on. */
    readonly headers: Readonly<Record<string, string | ReadonlyArray<string> | undefined>>
    /** The parsed JSON body. */
    readonly body: unknown
    /** Where the protocol's answer goes. */
    readonly response: McpResponseSink
}
