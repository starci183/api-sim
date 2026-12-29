import type { McpToolAnnotations } from "@modules/integrations/mcp"

/** What a tool does: reads only, changes, or throws data away; and whether it may reach the app's own server. */
export const toolHints = (kind: "read" | "set" | "act" | "destroy", openWorld = false): McpToolAnnotations => ({
    readOnlyHint: kind === "read",
    destructiveHint: kind === "destroy",
    idempotentHint: kind !== "act",
    openWorldHint: openWorld,
})
