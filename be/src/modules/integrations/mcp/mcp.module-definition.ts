import { defineCapabilityModule } from "@starci/nest-kit"
import type { McpServerOptions } from "./mcp.options"

/** The configurable-module base of the MCP integration; `isGlobal` is decided by the app root. */
export const { ConfigurableModuleClass, OPTIONS_TYPE } = defineCapabilityModule<McpServerOptions>()
