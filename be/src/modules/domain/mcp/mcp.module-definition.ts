import { defineCapabilityModule } from "@starci/nest-kit"
import type { McpOptions } from "./mcp.options"

/** The configurable-module base of the MCP capability; `isGlobal` is decided by the app root. */
export const { ConfigurableModuleClass, OPTIONS_TYPE } = defineCapabilityModule<McpOptions>()
